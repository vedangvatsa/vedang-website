/**
 * Quick responsive + landmark audit for local dev server.
 * Usage: node scripts/audit-page-layout.mjs [--base http://127.0.0.1:3002]
 */
import { chromium } from 'playwright';
import { readdirSync } from 'fs';
import { join } from 'path';

import { readFileSync } from 'fs';

const base = process.argv.includes('--base')
  ? process.argv[process.argv.indexOf('--base') + 1]
  : 'http://127.0.0.1:3002';

const useSitemap = process.argv.includes('--sitemap');
const limitArg = process.argv.includes('--limit')
  ? Number(process.argv[process.argv.indexOf('--limit') + 1])
  : null;

const essayDir = join(process.cwd(), 'src/content/essays');
const essaySlug = readdirSync(essayDir).find((f) => f.endsWith('.mdx'))?.replace(/\.mdx$/, '') ?? null;

let routes = [
  '/',
  '/about',
  '/essays',
  '/contact',
  '/health-protocols',
  '/developers',
  '/glossary',
  '/privacy',
  '/media',
  '/community',
  '/scan',
  '/lit',
  '/noslop',
  '/invoice',
  '/web3',
  '/automation',
  '/mcp',
  '/agentic',
  '/vibecoding',
  '/prompt',
  '/swarm-prediction',
  '/swarm-prediction/wiki',
  '/ailib',
  '/web3lib',
  '/job-boards',
  '/seo',
  '/admin',
  '/chart-export',
  ...(essaySlug ? [`/${essaySlug}`] : []),
];

if (useSitemap) {
  const sitemap = JSON.parse(
    readFileSync(join(process.cwd(), 'public/.well-known/sitemap.json'), 'utf8'),
  );
  routes = sitemap.urls.map((u) => new URL(u.url).pathname.replace(/\/$/, '') || '/');
  routes = [...new Set(routes)];
  if (limitArg) routes = routes.slice(0, limitArg);
}

const widths = [390, 1280];

const browser = await chromium.launch({ headless: true });
const issues = [];

for (const width of widths) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  for (const route of routes) {
    const url = `${base}${route}`;
    try {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
      if (!res || res.status() >= 400) {
        issues.push({ route, width, type: 'http', detail: `status ${res?.status() ?? 'none'}` });
        continue;
      }
      await page.waitForTimeout(800);
      const data = await page.evaluate(() => {
        const doc = document.documentElement;
        const overflow = doc.scrollWidth > doc.clientWidth + 1;
        const main = document.getElementById('main');
        const h1s = document.querySelectorAll('h1').length;
        const skip = [...document.querySelectorAll('a')].some((a) =>
          a.getAttribute('href') === '#main',
        );
        return {
          overflow,
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          hasMainId: !!main,
          h1Count: h1s,
          hasSkipLink: skip,
        };
      });
      if (data.overflow) {
        issues.push({
          route,
          width,
          type: 'overflow',
          detail: `scroll ${data.scrollWidth} > ${data.clientWidth}`,
        });
      }
      if (!data.hasMainId && route !== '/chart-export') {
        issues.push({ route, width, type: 'main-id', detail: 'missing #main' });
      }
      if (data.h1Count === 0 && route !== '/chart-export') {
        issues.push({ route, width, type: 'h1', detail: 'no h1' });
      }
      if (data.h1Count > 1 && !['/scan', '/job-boards', '/admin'].includes(route)) {
        issues.push({ route, width, type: 'h1', detail: `${data.h1Count} h1 elements` });
      }
      if (!data.hasSkipLink) {
        issues.push({ route, width, type: 'skip', detail: 'no skip link to #main' });
      }
    } catch (e) {
      issues.push({ route, width, type: 'error', detail: String(e.message || e).slice(0, 120) });
    }
  }
  await page.close();
}

await browser.close();

const unique = new Map();
for (const i of issues) {
  const key = `${i.route}|${i.type}|${i.detail}`;
  if (!unique.has(key)) unique.set(key, i);
}

const list = [...unique.values()].sort((a, b) => a.route.localeCompare(b.route));
console.log(`Audited ${routes.length} routes at ${widths.join(', ')}px (base ${base})`);
console.log(`Issues: ${list.length}`);
for (const i of list) {
  console.log(`  [${i.type}] ${i.route} @${i.width}px — ${i.detail}`);
}
process.exit(list.length > 0 ? 1 : 0);