/**
 * After `opennextjs-cloudflare build`, wire prerender HTML fast-path into `.open-next/worker.js`
 * and emit `.open-next/cloudflare/prerender-html.js` with build id + site headers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const openNextDir = path.join(root, '.open-next');
const workerPath = path.join(openNextDir, 'worker.js');
const templatePath = path.join(root, 'cloudflare/prerender-html.js');
const outFastPath = path.join(openNextDir, 'cloudflare/prerender-html.js');
const staticAssetsCacheDir = 'cdn-cgi/_next_cache';
const assetsCacheRoot = path.join(openNextDir, 'assets', staticAssetsCacheDir);
const buildCacheRoot = path.join(openNextDir, 'cache');

function listBuildIds(cacheRoot) {
  if (!fs.existsSync(cacheRoot)) {
    return [];
  }
  return fs
    .readdirSync(cacheRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== '__fetch')
    .map((entry) => entry.name);
}

/** Mirror OpenNext `populateStaticAssetsIncrementalCache` for local preview and patch. */
function ensureStaticCacheInAssets() {
  if (!fs.existsSync(buildCacheRoot)) {
    throw new Error(`Missing ${buildCacheRoot}. Run opennextjs-cloudflare build first.`);
  }
  if (fs.existsSync(assetsCacheRoot)) {
    return;
  }
  fs.mkdirSync(path.dirname(assetsCacheRoot), { recursive: true });
  fs.cpSync(buildCacheRoot, assetsCacheRoot, { recursive: true });
}

function readBuildId() {
  ensureStaticCacheInAssets();
  for (const cacheRoot of [assetsCacheRoot, buildCacheRoot]) {
    const buildIds = listBuildIds(cacheRoot);
    if (buildIds.length === 1) {
      return buildIds[0];
    }
    if (buildIds.length > 1) {
      throw new Error(
        `Expected one build id under ${cacheRoot}, found: ${buildIds.join(', ')}`,
      );
    }
  }
  throw new Error('No OpenNext incremental cache build id found under .open-next/cache');
}

async function readStaticSiteHeaders() {
  const nextConfigModule = await import(path.join(root, 'next.config.mjs'));
  const nextConfig = nextConfigModule.default ?? nextConfigModule;
  const headerGroups = await nextConfig.headers();
  const globalRule = headerGroups.find((group) => group.source === '/:path*');
  if (!globalRule?.headers?.length) {
    throw new Error('Could not read /:path* headers from next.config.mjs');
  }
  /** @type {Record<string, string>} */
  const map = {};
  for (const { key, value } of globalRule.headers) {
    map[key] = value;
  }
  if (map['Content-Security-Policy']) {
    map['Content-Security-Policy'] = map['Content-Security-Policy'].replace(
      "'unsafe-eval' ",
      '',
    );
  }
  return map;
}

function emitFastPathModule(buildId, staticHeaders) {
  let source = fs.readFileSync(templatePath, 'utf8');
  source = source.replaceAll('__OPEN_NEXT_BUILD_ID__', buildId);
  const injected = `const INJECTED = {\n  buildId: ${JSON.stringify(buildId)},\n  staticSiteHeaders: ${JSON.stringify(staticHeaders, null, 2)},\n};`;
  source = source.replace(
    /const INJECTED = \{[\s\S]*?\};/,
    injected,
  );
  fs.mkdirSync(path.dirname(outFastPath), { recursive: true });
  fs.writeFileSync(outFastPath, source);
}

const WORKER_IMPORT =
  'import { tryPrerenderHtmlFastPath } from "./cloudflare/prerender-html.js";\n';

const FAST_PATH_BLOCK = `
            const fastPathResponse = await tryPrerenderHtmlFastPath(reqOrResp, env);
            if (fastPathResponse) {
                return fastPathResponse;
            }`;

function patchWorker() {
  if (!fs.existsSync(workerPath)) {
    throw new Error(`Missing ${workerPath}. Run opennextjs-cloudflare build first.`);
  }

  let worker = fs.readFileSync(workerPath, 'utf8');

  worker = worker.replace(
    /import \{ tryPrerenderHtmlFastPath \} from ["'].\/cloudflare\/prerender-html(?:-fast-path)?\.m?js["'];\n/g,
    '',
  );

  if (!worker.includes('tryPrerenderHtmlFastPath')) {
    const marker = 'import { handler as middlewareHandler } from "./middleware/handler.mjs";';
    if (!worker.includes(marker)) {
      throw new Error('Unexpected worker.js template; cannot inject fast-path import');
    }
    worker = worker.replace(marker, `${marker}\n${WORKER_IMPORT}`);
  } else if (!worker.includes(WORKER_IMPORT.trim())) {
    const marker = 'import { handler as middlewareHandler } from "./middleware/handler.mjs";';
    worker = worker.replace(marker, `${marker}\n${WORKER_IMPORT}`);
  }

  const middlewareGuard =
    '            if (reqOrResp instanceof Response) {\n                return reqOrResp;\n            }';

  if (worker.includes('tryPrerenderHtmlFastPath(reqOrResp, env)')) {
    console.log('patch-opennext-worker: worker.js fast-path call already present');
  } else {
    if (!worker.includes(middlewareGuard)) {
      throw new Error('Unexpected worker.js template; cannot inject fast-path handler');
    }
    worker = worker.replace(middlewareGuard, `${middlewareGuard}${FAST_PATH_BLOCK}`);
    console.log('patch-opennext-worker: injected fast-path into worker.js');
  }

  fs.writeFileSync(workerPath, worker);
}

const buildId = readBuildId();
const staticHeaders = await readStaticSiteHeaders();
emitFastPathModule(buildId, staticHeaders);
patchWorker();
console.log(`patch-opennext-worker: BUILD_ID=${buildId}`);