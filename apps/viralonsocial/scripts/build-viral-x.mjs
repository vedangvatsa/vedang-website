#!/usr/bin/env node
/** Build public/data/viral/x/posts.json from the configured X outlier feed API. */

import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'data', 'viral', 'x');
const API = process.env.VIRAL_X_FEED_URL;
const LIMIT = 100;
const DELAY_MS = 250;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slim(post) {
  return {
    id: post.id,
    handle: post.handle,
    name: post.name,
    text: post.text,
    postedAt: post.posted_at,
    likes: post.likes,
    reposts: post.reposts ?? 0,
    replies: post.replies ?? 0,
    multiple: post.multiple,
    baselineMedian: post.baseline_median,
    industry: post.industry || null,
    format: post.format || null,
    avatarUrl: post.avatar_url || null,
    media: (post.media || []).map((m) => ({ type: m.type, url: m.url })),
    isQuote: Boolean(post.is_quote),
    topics: post.topics || [],
    url: `https://x.com/${post.handle}/status/${post.id}`,
  };
}

async function fetchPage(offset) {
  const url = `${API}?offset=${offset}&limit=${LIMIT}&minx=5&sort=multiple`;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} at offset ${offset}`);
  return res.json();
}

async function main() {
  if (!API) {
    console.error('Set VIRAL_X_FEED_URL to the X outlier posts API endpoint (JSON, paginated with offset/limit/more).');
    process.exit(1);
  }
  const all = [];
  let offset = 0;
  let more = true;

  while (more) {
    const data = await fetchPage(offset);
    const batch = data.posts || [];
    if (!batch.length) break;
    all.push(...batch.map(slim));
    more = Boolean(data.more);
    offset += batch.length;
    process.stdout.write(`\rFetched ${all.length} posts…`);
    if (more) await sleep(DELAY_MS);
  }

  console.log(`\nTotal: ${all.length}`);

  all.sort((a, b) => b.multiple - a.multiple);

  const industries = {};
  for (const p of all) {
    const k = p.industry || 'other';
    industries[k] = (industries[k] || 0) + 1;
  }

  const syncedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const meta = {
    syncedAt,
    totalPosts: all.length,
    industries: Object.entries(industries)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  };

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
  await writeFile(path.join(OUT_DIR, 'posts.json'), `${JSON.stringify(all)}\n`);
  console.log(`Wrote ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});