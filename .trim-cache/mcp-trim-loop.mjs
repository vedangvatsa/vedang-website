#!/usr/bin/env node
/**
 * Resend list+delete loop (MCP-equivalent REST). Skips keep IDs file.
 * Rate limit: 8 DELETE/s, 2 LIST/s. Updates .resend-trim-state.json.
 */
import fs from 'node:fs';

const ROOT = '/Users/vedang/ZCodeProject/vedang-website';
const KEEP_FILE = `${ROOT}/.resend-keep-ids.txt`;
const STATE_FILE = `${ROOT}/.resend-trim-state.json`;
const BASE = 'https://api.resend.com';
const MAX_DELETES = Number(process.env.TRIM_MAX_DELETES || 5000);
const MAX_MS = Number(process.env.TRIM_MAX_MS || 30 * 60 * 1000);
const DELETE_RPS = 8;

const key = process.env.RESEND_API_KEY;
if (!key) {
  console.error('RESEND_API_KEY missing');
  process.exit(1);
}

const keep = new Set(
  fs.readFileSync(KEEP_FILE, 'utf8').split('\n').map(l => l.trim()).filter(Boolean)
);

const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
let after = state.listHeadAfter ?? '';
let deletedSession = 0;
let deletedOk = 0;
let alreadyGone = 0;
let rateLimited = 0;
let otherErrors = 0;
const started = Date.now();

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(path, { method = 'GET' } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}` },
  });
  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text };
  }
  return { status: res.status, body };
}

function saveState(extra = {}) {
  const next = {
    ...state,
    deletedCount: (state.deletedCount || 0) + deletedOk,
    mcpDeletedThisRun: (state.mcpDeletedThisRun || 0) + deletedOk + alreadyGone,
    deletedThisSubagentRun: deletedOk + alreadyGone,
    listHeadAfter: after,
    listBoundaryAfter: after,
    lastMcpTrimAt: new Date().toISOString(),
    ...extra,
  };
  fs.writeFileSync(STATE_FILE, `${JSON.stringify(next, null, 2)}\n`);
}

while (deletedSession < MAX_DELETES && Date.now() - started < MAX_MS) {
  const q = new URLSearchParams({ limit: '100' });
  if (after) q.set('after', after);
  const list = await api(`/contacts?${q}`);
  if (list.status === 429) {
    rateLimited++;
    await sleep(1000);
    continue;
  }
  if (list.status !== 200) {
    otherErrors++;
    console.error('list failed', list.status, list.body);
    await sleep(2000);
    continue;
  }
  const items = list.body?.data ?? [];
  if (!items.length) {
    console.error('list empty, done');
    break;
  }
  const toDelete = items.map(c => c.id).filter(id => id && !keep.has(id));
  if (!toDelete.length) {
    after = items[items.length - 1]?.id || after;
    await sleep(200);
    continue;
  }
  for (const id of toDelete) {
    if (deletedSession >= MAX_DELETES || Date.now() - started >= MAX_MS) break;
    const del = await api(`/contacts/${id}`, { method: 'DELETE' });
    if (del.status === 200 || del.status === 204) {
      deletedOk++;
      deletedSession++;
    } else if (del.status === 404) {
      alreadyGone++;
      deletedSession++;
    } else if (del.status === 429) {
      rateLimited++;
      await sleep(1000);
      continue;
    } else {
      otherErrors++;
      console.error('delete failed', id, del.status, del.body);
    }
    if (deletedSession % 50 === 0) {
      saveState();
      console.error(
        `[mcp-trim] session=${deletedSession} ok=${deletedOk} gone=${alreadyGone} 429=${rateLimited} after=${after}`
      );
    }
    await sleep(1000 / DELETE_RPS);
  }
  after = items[items.length - 1]?.id || after;
  await sleep(400);
}

saveState({
  sessionStats: { deletedOk, alreadyGone, rateLimited, otherErrors, deletedSession },
});
console.error(
  JSON.stringify({
    done: true,
    deletedOk,
    alreadyGone,
    deletedSession,
    rateLimited,
    otherErrors,
    after,
    elapsedMs: Date.now() - started,
  })
);