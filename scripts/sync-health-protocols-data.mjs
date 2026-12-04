#!/usr/bin/env node
/**
 * Sync protocol JSON from the health-protocols research repo into public/.
 *
 * Usage:
 *   node scripts/sync-health-protocols-data.mjs
 *   node scripts/sync-health-protocols-data.mjs /path/to/health-protocols
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const sourceRoot =
  process.argv[2] ||
  process.env.HEALTH_PROTOCOLS_REPO ||
  path.join(root, '.health-protocols-data');

const protocolsSrc = path.join(sourceRoot, 'data', 'protocols.json');
const hubermanSrc = path.join(sourceRoot, 'data', 'huberman.json');
const attiaSrc = path.join(sourceRoot, 'data', 'attia.json');
const johnsonSrc = path.join(sourceRoot, 'data', 'johnson.json');

if (!fs.existsSync(protocolsSrc)) {
  console.error(`Missing ${protocolsSrc}`);
  console.error('Clone the health-protocols research repo into .health-protocols-data or pass a path.');
  process.exit(1);
}

const CATEGORY_ALIASES = {
  Breathwork: 'Breathing',
  'Heat Exposure': 'Cold/Heat Exposure',
};

function normalizeCategory(category) {
  return CATEGORY_ALIASES[category] || category;
}

const protocols = JSON.parse(fs.readFileSync(protocolsSrc, 'utf8'));
for (const p of protocols) {
  p.category = normalizeCategory(p.category);
}

function countVideos(file) {
  if (!fs.existsSync(file)) return 0;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(data) ? data.length : 0;
}

const videoCounts = {
  'Andrew Huberman': countVideos(hubermanSrc),
  'Peter Attia': countVideos(attiaSrc),
  'Bryan Johnson': countVideos(johnsonSrc),
};

const authorProtocolCounts = {};
const categoryCounts = {};
for (const p of protocols) {
  authorProtocolCounts[p.author] = (authorProtocolCounts[p.author] || 0) + 1;
  categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
}

const meta = {
  protocolCount: protocols.length,
  videoCount: Object.values(videoCounts).reduce((a, b) => a + b, 0),
  categoryCount: Object.keys(categoryCounts).length,
  authors: Object.keys(videoCounts).map((name) => ({
    name,
    videos: videoCounts[name],
    protocols: authorProtocolCounts[name] || 0,
  })),
  categoryCounts,
  syncedAt: new Date().toISOString(),
};

const outProtocols = path.join(root, 'public', 'health-protocols-data.json');
const outMeta = path.join(root, 'public', 'health-protocols-meta.json');

fs.writeFileSync(outProtocols, JSON.stringify(protocols));
fs.writeFileSync(outMeta, JSON.stringify(meta, null, 2));

console.log(`Wrote ${protocols.length} protocols → public/health-protocols-data.json`);
console.log(`Wrote meta (${meta.videoCount} videos) → public/health-protocols-meta.json`);