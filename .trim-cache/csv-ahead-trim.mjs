#!/usr/bin/env node
/** Delete CSV rows ahead of delete-file cursor; skip keep IDs. */
import fs from 'node:fs';

const ROOT = '/Users/vedang/ZCodeProject/vedang-website';
const STATE_FILE = `${ROOT}/.resend-trim-state.json`;
const CSV = process.env.TRIM_CSV || '/Users/vedang/Downloads/resend-150k-contacts-hashtagweb3-1796933329303.csv';
const START_ROW = Number(process.env.TRIM_CSV_START || 9200);
const MAX = Number(process.env.TRIM_MAX_DELETES || 4800);
const RPS = Number(process.env.TRIM_RPS || 6);
const BASE = 'https://api.resend.com';
const key = process.env.RESEND_API_KEY;
if (!key) process.exit(1);

const keepIds = new Set(
  fs.readFileSync(`${ROOT}/.resend-keep-ids.txt`, 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
);
const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
const lines = fs.readFileSync(CSV, 'utf8').split('\n');
const header = lines[0].split(',').map(h => h.trim().toLowerCase());
const idIdx = header.indexOf('id');
const emailIdx = header.indexOf('email');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0;
let gone = 0;
let err = 0;
let row = START_ROW;

async function del(email) {
  const res = await fetch(`${BASE}/contacts/${encodeURIComponent(email)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${key}` },
  });
  if (res.status === 200 || res.status === 204) return 'ok';
  if (res.status === 404) return 'gone';
  if (res.status === 429) return 'rate';
  return 'err';
}

for (; row < lines.length - 1 && ok + gone < MAX; row++) {
  const cols = lines[row].split(',');
  const id = (cols[idIdx] || '').trim();
  const email = (cols[emailIdx] || '').trim().toLowerCase();
  if (!email.includes('@')) continue;
  if (keepIds.has(id)) continue;
  const result = await del(email);
  if (result === 'ok') ok++;
  else if (result === 'gone') gone++;
  else if (result === 'rate') {
    await sleep(1200);
    row--;
    continue;
  } else err++;
  if ((ok + gone) % 100 === 0) {
    state.deletedCount = (state.deletedCount || 0) + ok;
    state.csvAheadTrim = { startRow: START_ROW, currentRow: row, ok, gone, err };
    state.deletedThisSubagentRun = (state.deletedThisSubagentRun || 0) + ok + gone;
    fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
    process.stderr.write(`[csv-ahead] row=${row} ok=${ok} gone=${gone} err=${err}\n`);
  }
  await sleep(1000 / RPS);
}

state.deletedCount = (state.deletedCount || 0) + ok;
state.csvAheadTrim = { startRow: START_ROW, currentRow: row, ok, gone, err, done: true };
state.deletedThisSubagentRun = (state.deletedThisSubagentRun || 0) + ok + gone;
fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
console.log(JSON.stringify({ ok, gone, err, lastRow: row }));