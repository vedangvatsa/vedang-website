/**
 * Serve prerendered App Router HTML from OpenNext static incremental cache (Workers ASSETS)
 * without loading handler.mjs. Constants are injected by scripts/patch-opennext-worker.mjs.
 */

const CACHE_DIR = 'cdn-cgi/_next_cache';

/** @type {{ buildId: string; staticSiteHeaders: Record<string, string> }} */
const INJECTED = {
  buildId: '__OPEN_NEXT_BUILD_ID__',
  staticSiteHeaders: {},
};

const CACHE_CONTROL_HTML =
  's-maxage=31536000, stale-while-revalidate=2592000';

const MIDDLEWARE_HEADERS = {
  Vary: 'Accept, User-Agent, Accept-Encoding',
  'RateLimit-Limit': '120',
  'RateLimit-Remaining': '119',
  'RateLimit-Reset': '60',
};

/**
 * @param {string} pathname App pathname without basePath (may include trailing slash)
 * @returns {string | null} Cache pathname suffix e.g. `/index`, `/stateofai`, `/glossary/llm`
 */
export function pathnameToCachePathname(pathname) {
  let p = pathname;
  if (p.length > 1 && p.endsWith('/')) {
    p = p.slice(0, -1);
  }
  if (p === '' || p === '/') {
    return '/index';
  }

  const segments = p.split('/').filter(Boolean);
  if (segments.some((segment) => segment === '..' || segment === '.')) {
    return null;
  }

  const normalized = segments
    .map((segment) => {
      try {
        const decoded = decodeURIComponent(segment);
        return decoded.replace(/([/#?]|%(2f|23|3f|5c))/gi, (char) => encodeURIComponent(char));
      } catch {
        return segment;
      }
    })
    .join('/');

  return `/${normalized}`;
}

/**
 * @param {string} buildId
 * @param {string} pathname
 */
export function buildCacheAssetRelPath(buildId, pathname) {
  const cachePathname = pathnameToCachePathname(pathname);
  if (!cachePathname) {
    return null;
  }
  return `${CACHE_DIR}/${buildId}${cachePathname}.cache`.replace(/\/+/g, '/');
}

/**
 * @param {Request} request
 */
export function shouldBypassPrerenderFastPath(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return true;
  }

  const hdrs = request.headers;
  if (hdrs.get('rsc') === '1') return true;
  if (hdrs.get('next-action')) return true;
  if (hdrs.get('next-router-prefetch')) return true;
  if (hdrs.get('next-router-segment-prefetch')) return true;
  if (hdrs.get('x-prerender-revalidate')) return true;
  if (hdrs.get('x-prerender-revalidate-if-generated')) return true;

  const cookie = hdrs.get('cookie') ?? '';
  if (cookie.includes('__prerender_bypass') || cookie.includes('__next_preview_data')) {
    return true;
  }

  const accept = hdrs.get('accept') ?? '';
  if (accept.includes('text/x-component')) return true;

  return false;
}

/**
 * @param {string} pathname
 */
export function shouldTryPrerenderFastPath(pathname) {
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/md/') ||
    pathname.startsWith('/cdn-cgi/') ||
    pathname.startsWith('/agent/')
  ) {
    return false;
  }

  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  if (last && /\.[a-z0-9]+$/i.test(last)) {
    return false;
  }

  return true;
}

/**
 * @param {Request} request
 * @param {{ ASSETS?: { fetch: typeof fetch } }} env
 * @param {{ buildId: string; staticSiteHeaders: Record<string, string> }} config
 * @returns {Promise<Response | null>}
 */
export async function tryPrerenderHtmlFastPathWithConfig(request, env, config) {
  if (shouldBypassPrerenderFastPath(request)) {
    return null;
  }

  const url = new URL(request.url);
  let pathname = url.pathname;
  const basePath = globalThis.__NEXT_BASE_PATH__ ?? '';
  if (basePath && pathname.startsWith(basePath)) {
    pathname = pathname.slice(basePath.length) || '/';
  }

  if (!shouldTryPrerenderFastPath(pathname)) {
    return null;
  }

  const assetRel = buildCacheAssetRelPath(config.buildId, pathname);
  if (!assetRel) {
    return null;
  }

  const assets = env.ASSETS;
  if (!assets) {
    return null;
  }

  const cacheRes = await assets.fetch(`http://assets.local/${assetRel}`);
  if (!cacheRes.ok) {
    await cacheRes.body?.cancel();
    return null;
  }

  let cached;
  try {
    cached = await cacheRes.json();
  } catch {
    await cacheRes.body?.cancel();
    return null;
  }

  if (!cached || cached.type !== 'app') {
    return null;
  }

  const html = cached.html;
  if (typeof html !== 'string' || html.length === 0) {
    return null;
  }

  const outHeaders = new Headers();
  for (const [key, value] of Object.entries(config.staticSiteHeaders)) {
    outHeaders.set(key, value);
  }
  for (const [key, value] of Object.entries(MIDDLEWARE_HEADERS)) {
    outHeaders.set(key, value);
  }
  outHeaders.set('content-type', 'text/html; charset=utf-8');
  outHeaders.set('cache-control', CACHE_CONTROL_HTML);
  outHeaders.set('x-opennext-cache', 'HIT');
  outHeaders.set('x-nextjs-prerender', '1');

  const metaHeaders = cached.meta?.headers;
  if (metaHeaders && typeof metaHeaders === 'object') {
    for (const [key, value] of Object.entries(metaHeaders)) {
      if (key.toLowerCase() === 'x-next-cache-tags') continue;
      if (typeof value === 'string') {
        outHeaders.set(key, value);
      }
    }
  }

  const status = cached.meta?.status ?? 200;

  if (request.method === 'HEAD') {
    outHeaders.set('content-length', String(new TextEncoder().encode(html).length));
    return new Response(null, { status, headers: outHeaders });
  }

  return new Response(html, { status, headers: outHeaders });
}

/**
 * @param {Request} request
 * @param {{ ASSETS?: { fetch: typeof fetch } }} env
 * @returns {Promise<Response | null>}
 */
export function tryPrerenderHtmlFastPath(request, env) {
  return tryPrerenderHtmlFastPathWithConfig(request, env, INJECTED);
}