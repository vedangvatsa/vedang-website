import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { ROOT, selectDue, type VizPost, readQueue, publicVideoUrl, localVideo, publicThumbnailUrl } from './viz-publishing.js';
import { buildInput, applyBufferStatus, runPlatform, PLATFORMS, chooseChannel } from './buffer-viz-scheduled-executor.js';
import { runPlatform as runNative } from './native-viz-scheduled-executor.js';
import { captionLength, validateCaption, validateConciseBufferCaption, conciseBufferCaption, validateVideoOnlyCaption, LIMITS } from './viz-captions.mjs';
import { needsBufferWork } from './viz-queue-time.mjs';
import { sourceCredit } from './viz-source-credit.mjs';
import { configuredDirectPlatforms, DIRECT_PLATFORMS } from './viz-platforms.mjs';
import { encodeLinkedInPlainText } from './linkedin-plain-text.mjs';
import { farcasterPlaylistAsset } from '../src/lib/social-video.js';

const entry = (id: string, time = '09:00'): VizPost => ({ id, posted: false, scheduleDate: '2026-09-25', scheduleTime: time, title: 'Population', text: 'Population, 2000-2024.', description: 'Population, 2000-2024.' });

test('LinkedIn plain captions escape markup delimiters without dropping source or music credits', () => {
  const original = 'Coffee production (tonnes).\nFAO https://www.fao.org/faostat/en/#data/QCL\nMusic by Scott Buckley\n#DataVisualization';
  const encoded = encodeLinkedInPlainText(original);
  assert.equal(encoded, 'Coffee production \\(tonnes\\).\nFAO https://www.fao.org/faostat/en/\\#data/QCL\nMusic by Scott Buckley\n\\#DataVisualization');
  assert.equal(encodeLinkedInPlainText(String.raw`|{}@[]()<>#\*_~`), String.raw`\|\{\}\@\[\]\(\)\<\>\#\\\*\_\~`);
  const coffee = readQueue(path.join(ROOT, 'scripts/viz-linkedin-posts.json')).find(p => p.id === 'viz-b2-linkedin-70')!;
  const payload = encodeLinkedInPlainText(coffee.text);
  assert.ok(payload.includes('\\(tonnes\\)'));
  assert.ok(payload.includes(String(coffee.musicCredit)));
  assert.throws(() => encodeLinkedInPlainText(' '), /empty/);
});

test('catch-up gate waits for the slot, recovers a missed trigger and skips completed slots', () => {
  const posts = [entry('one'), entry('two', '14:00'), entry('three', '20:00')];
  assert.equal(needsBufferWork(posts, new Date('2026-09-25T03:29:00Z')), false);
  assert.equal(needsBufferWork(posts, new Date('2026-09-25T05:00:00Z')), true);
  posts[0].posted = true;
  posts[0].attemptedSlot = '2026-09-25T09:00';
  assert.equal(needsBufferWork(posts, new Date('2026-09-25T05:10:00Z')), false);
  assert.equal(needsBufferWork(posts, new Date('2026-09-25T08:30:00Z')), true);
});

test('cooldown enforces minimum 7-8h gap between consecutive publications when configured', () => {
  const prevCooldown = process.env.VIZ_COOLDOWN_HOURS;
  process.env.VIZ_COOLDOWN_HOURS = '7';
  try {
    const posts = [
      { ...entry('one'), posted: true, attemptedSlot: '2026-09-25T09:00', attemptedAt: '2026-09-25T03:30:00Z' },
      entry('two', '17:00'),
    ];
    // 3 hours after first post (06:30Z = 12:00 IST): in cooldown, must return false / no post
    assert.equal(needsBufferWork(posts, new Date('2026-09-25T06:30:00Z')), false);
    // 6 hours after first post (09:30Z = 15:00 IST): still in 7h cooldown, must return false
    assert.equal(needsBufferWork(posts, new Date('2026-09-25T09:30:00Z')), false);
    // 8 hours after first post (11:30Z = 17:00 IST): slot 17:00 active, cooldown expired, post is due!
    assert.equal(needsBufferWork(posts, new Date('2026-09-25T11:30:00Z')), true);
    assert.equal(selectDue(posts, new Date('2026-09-25T11:30:00Z')).post?.id, 'two');
  } finally {
    if (prevCooldown === undefined) {
      delete process.env.VIZ_COOLDOWN_HOURS;
    } else {
      process.env.VIZ_COOLDOWN_HOURS = prevCooldown;
    }
  }
});

test('catch-up gate reconciles submitted posts without creating a second post', () => {
  const posts = [{ ...entry('one'), state: 'submitted' as const, bufferPostId: 'remote' }];
  assert.equal(needsBufferWork(posts, new Date('2026-09-25T05:00:00Z')), true);
  assert.throws(() => selectDue(posts, new Date('2026-09-25T05:00:00Z')), /reconcile/);
});

test('paused account queues preserve unresolved evidence without replaying the previous campaign', () => {
  const old = { ...entry('old-campaign'), paused: true, state: 'uncertain' as const, error: 'Expired token', bufferPostId: 'old-remote' };
  const fresh = { ...entry('new-campaign'), scheduleDate: '2026-10-16' };
  assert.equal(needsBufferWork([old], new Date('2026-10-16T08:30:00Z')), false);
  assert.equal(selectDue([old, fresh], new Date('2026-10-16T08:30:00Z')).post?.id, 'new-campaign');
  assert.equal(old.state, 'uncertain');
  assert.equal(old.error, 'Expired token');
  const blockedAccount = [{ ...fresh, paused: true }];
  assert.equal(selectDue(blockedAccount, new Date('2026-10-16T08:30:00Z')).post, undefined);
  // A pause must not permit a second publish attempt in an already-used slot.
  const attempted = { ...old, attemptedSlot: '2026-10-16T09:00' };
  assert.equal(selectDue([attempted, fresh], new Date('2026-10-16T08:30:00Z')).post, undefined);
});

test('all Buffer payloads publish now without dueAt or a Buffer queue mode', () => {
  for (const p of PLATFORMS) {
    const input = buildInput(p.service, entry('one'), 'channel', 'https://cdn.example/video.mp4');
    assert.equal(input.mode, 'shareNow');
    assert.equal(input.schedulingType, 'automatic');
    assert.equal('dueAt' in input, false);
    assert.equal(input.assets[0].video.url, 'https://cdn.example/video.mp4');
    assert.equal('thumbnailUrl' in input.assets[0].video, false);
  }
  const cover = { ...entry('cover'), thumbnailOffsetMs: 1000 };
  const instagram = buildInput('instagram', cover, 'channel', 'https://cdn.example/video.mp4');
  const tiktok = buildInput('tiktok', cover, 'channel', 'https://cdn.example/video.mp4');
  const youtube = buildInput('youtube', cover, 'channel', 'https://cdn.example/video.mp4');
  assert.equal(instagram.assets[0].video.metadata?.thumbnailOffset, 1000);
  assert.equal(tiktok.assets[0].video.metadata?.thumbnailOffset, 1000);
  assert.equal(youtube.assets[0].video.metadata, undefined);
  assert.equal('thumbnailUrl' in instagram.assets[0].video, false);
});

test('IST boundary and repeated runs permit one publication per campaign slot', () => {
  const posts = [entry('one'), entry('two', '14:00'), entry('three', '20:00')];
  assert.equal(selectDue(posts, new Date('2026-09-25T03:29:59Z')).post, undefined);
  const due = selectDue(posts, new Date('2026-09-25T03:30:00Z'));
  assert.equal(due.post?.id, 'one');
  posts[0].posted = true;
  posts[0].attemptedSlot = due.slot;
  assert.equal(selectDue(posts, new Date('2026-09-25T03:31:00Z')).post, undefined);
  assert.equal(selectDue(posts, new Date('2026-09-25T08:30:00Z')).post?.id, 'two');
});

test('Buffer captions can link directly to hosted notes when the website deployment is unavailable', () => {
  const old = process.env.VIZ_NOTES_BASE_URL;
  process.env.VIZ_NOTES_BASE_URL = 'https://raw.githubusercontent.com/vedangvatsa/vedang-website/main/public';
  const p = { ...entry('one'), notesUrl: 'https://veda.ng/viz-notes/01.txt', description: 'Population. Credits https://veda.ng/viz-notes/01.txt' };
  try {
    const input = buildInput('youtube', p, 'channel', 'https://cdn.example/video.mp4');
    assert.ok(input.text.includes('https://raw.githubusercontent.com/vedangvatsa/vedang-website/main/public/viz-notes/01.txt'));
    assert.ok(!input.text.includes('https://veda.ng/viz-notes/'));
  } finally {
    if (old) process.env.VIZ_NOTES_BASE_URL = old; else delete process.env.VIZ_NOTES_BASE_URL;
  }
});

test('late runs take oldest due entry but do not drain backlog; backlog continues after final date', () => {
  const posts = [entry('one'), entry('two', '14:00'), entry('three', '20:00')];
  const due = selectDue(posts, new Date('2026-09-26T08:30:00Z'));
  assert.equal(due.post?.id, 'one');
  posts[0].posted = true;
  posts[0].attemptedSlot = due.slot;
  assert.equal(selectDue(posts, new Date('2026-09-26T08:31:00Z')).post, undefined);
  assert.equal(selectDue(posts, new Date('2026-09-26T14:30:00Z')).post?.id, 'two');
});

test('ambiguous or failed publication blocks retries and duplicate next posts', () => {
  for (const state of ['publishing', 'submitted', 'uncertain', 'failed'] as const) {
    const posts = [{ ...entry('one'), state }, entry('two', '14:00')];
    assert.throws(() => selectDue(posts, new Date('2026-09-26T08:30:00Z')), /reconcile/);
  }
});

test('Buffer acceptance is not publication; only sent sets posted', () => {
  const p = entry('one');
  const remote = { id: 'remote', status: 'sending', shareMode: 'shareNow', schedulingType: 'automatic' };
  applyBufferStatus(p, remote);
  assert.equal(p.posted, false);
  assert.equal(p.state, 'submitted');
  applyBufferStatus(p, { ...remote, status: 'sent', sentAt: '2026-09-25T03:30:20Z', externalLink: 'https://example.com/post' });
  assert.equal(p.posted, true);
  assert.equal(p.postedAt, '2026-09-25T03:30:20Z');
  assert.equal(p.postUrl, 'https://example.com/post');
});

test('Buffer rejects reminder/scheduled fallback and failure states', () => {
  const p = entry('one');
  assert.throws(() => applyBufferStatus(p, { id: 'remote', status: 'scheduled', shareMode: 'customScheduled', schedulingType: 'automatic' }), /shareNow/);
  assert.equal(p.state, 'uncertain');
  assert.equal(p.bufferPostId, 'remote');
  const failed = entry('two');
  applyBufferStatus(failed, { id: 'remote2', status: 'error', shareMode: 'shareNow', schedulingType: 'automatic' });
  assert.equal(failed.posted, false);
  assert.equal(failed.state, 'failed');
});

test('channel selection rejects ambiguity and disconnected accounts', () => {
  const channel = { id: 'a', service: 'youtube', isDisconnected: false, isLocked: false };
  assert.throws(() => chooseChannel('youtube', 'UNSET_TEST_CHANNEL', [channel, { ...channel, id: 'b' }]), /Expected one/);
  assert.throws(() => chooseChannel('youtube', 'UNSET_TEST_CHANNEL', [{ ...channel, isDisconnected: true }]), /disconnected/);
});

test('all captions fit their platform and retain their declared caption format', () => {
  const all = Object.keys(LIMITS).map(platform => ({ platform, posts: readQueue(path.join(ROOT, 'scripts', `viz-${platform}-posts.json`)) }));
  for (const { platform, posts } of all) {
    assert.equal(posts.filter(p => !p.batchId && !p.id.startsWith('explainer-')).length, 50, 'Original campaign must remain intact');
    assert.equal(new Set(posts.map(p => p.id)).size, posts.length);
    for (const p of posts) {
      const text = platform === 'youtube' ? p.description : p.text;
      validateCaption(platform, text);
      if (p.batchId === '2026-10-16') {
        if (p.captionStyle === 'concise-v2') {
          validateVideoOnlyCaption(text);
          assert.equal(p.audioAttributionRequired, false);
          assert.ok(String(p.video).includes('/no-attribution/'));
          assert.equal(p.audioLicense, 'Mixkit Stock Music Free License');
        } else {
          assert.equal(p.posted, true, 'Unpublished batch captions must use the requested video-only format');
          assert.ok(['licensed-v2', 'licensed-short-v2'].includes(String(p.captionStyle)));
          assert.ok(text?.includes(String(p.musicCredit)), 'Required music attribution missing');
          if (p.captionStyle === 'licensed-short-v2') {
            assert.ok(text?.includes(String(p.publicNotesUrl)), 'Source definitions and track notes missing');
            assert.ok(text?.includes('https://creativecommons.org/licenses/by/4.0/'));
            assert.equal(p.sourceCredit, sourceCredit({ sourceOrganization: p.sourceOrganization }));
            assert.ok(text?.includes(`Source ${p.sourceCredit}.`));
          } else assert.ok(text?.includes(String(p.sourceUrl)), 'Data source link missing');
        }
      } else if (!p.posted && !p.id.startsWith("explainer-")) {
        assert.equal(p.captionStyle, 'concise-v1');
        validateConciseBufferCaption(text);
        assert.equal(p.sourceCredit, sourceCredit({ sourceOrganization: p.sourceOrganization }));
        assert.ok(text?.endsWith(`Data source: ${p.sourceCredit}.`));
      }
      if (p.notesUrl) {
        const notes = new URL(String(p.notesUrl));
        assert.ok(fs.existsSync(path.join(ROOT, 'public', notes.pathname)));
      }
    }
  }
});

test('second batch covers all eleven platforms with 88 entries and two editorial holds', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/viz-batch2-assets/manifest.json'), 'utf8'));
  assert.equal(manifest.totalProduced, 90);
  assert.equal(manifest.queuedPerPlatform, 88);
  assert.deepEqual([...manifest.platforms].sort(), Object.keys(LIMITS).sort());
  const blockedPlatforms = new Set(Object.keys(manifest.blockedPlatforms || {}));
  assert.ok([...blockedPlatforms].every(platform => manifest.platforms.includes(platform)));
  assert.deepEqual(Object.keys(manifest.holds).sort(), ['bank-atms', 'secure-servers']);
  assert.equal(new Set(manifest.videos.map((v: any) => v.indicator)).size, 90);
  const queued = manifest.videos.filter((v: any) => v.status === 'queued');
  assert.equal(queued.length, 88);
  const audio = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/viz-batch2-assets/audio-revision/manifest.json'), 'utf8'));
  assert.equal(audio.videoCount, 88);
  assert.equal(audio.attributionRequired, false);
  for (const asset of queued) {
    const digest = createHash('sha256').update(fs.readFileSync(path.join(ROOT, asset.video))).digest('hex');
    assert.equal(digest, asset.videoSha256, `Media changed for ${asset.slug}`);
    const receipt = audio.videos.find((v: any) => v.slug === asset.slug);
    assert.equal(receipt.videoSha256, asset.videoSha256);
    assert.equal(receipt.videoStreamUnchanged, true);
    assert.equal(asset.audioAttributionRequired, false);
  }
  let schedule: unknown;
  const captionsBySlug = new Map<string, Set<string>>();
  for (const platform of manifest.platforms) {
    const posts = readQueue(path.join(ROOT, 'scripts', `viz-${platform}-posts.json`)).filter(p => p.batchId === manifest.batchId);
    assert.equal(posts.length, 88);
    assert.equal(posts[0].slug, 'coffee');
    assert.ok(posts.every(p => !Object.hasOwn(manifest.holds, String(p.slug))));
    assert.ok(posts.every(p => ['01:00', '09:00', '17:00', '14:00', '20:00'].includes(p.scheduleTime)));
    const current = posts.map(p => [p.slug, p.scheduleDate, p.scheduleTime]);
    if (!schedule) schedule = current;
    for (const p of posts) {
      if (!p.posted) {
        const texts = captionsBySlug.get(String(p.slug)) || new Set<string>();
        texts.add(String(platform === 'youtube' ? p.description : p.text));
        captionsBySlug.set(String(p.slug), texts);
        assert.equal(p.paused === true, blockedPlatforms.has(platform) || Boolean(p.paused));
      }
    }
  }
  assert.ok([...captionsBySlug.values()].every(texts => texts.size === 1), 'Use the same approved concise pattern everywhere');
  for (const platform of ['x', 'threads']) {
    const legacyPending = readQueue(path.join(ROOT, 'scripts', `viz-${platform}-posts.json`)).filter(p => !p.batchId && !p.posted);
    assert.ok(legacyPending.every(p => p.paused === true), 'Older topics must not replay on reconnection');
  }
});

test('video-only captions reject links and production notes without confusing financial credit with attribution', () => {
  const good = 'How private-sector credit changed.\n\n2000-2024. Private-sector credit as a share of GDP.';
  validateVideoOnlyCaption(good);
  for (const extra of ['\nMusic by an artist', '\nNotes https://example.com', '\nSource FAO.', '\nVerified animation frames']) {
    assert.throws(() => validateVideoOnlyCaption(good + extra), /links or production/);
  }
  const p = readQueue(path.join(ROOT, 'scripts/viz-facebook-posts.json')).find(p => p.id === 'viz-b2-facebook-70')!;
  assert.doesNotThrow(() => localVideo(p));
  assert.throws(() => localVideo({ ...p, audioAttributionRequired: true }), /no-attribution audio/);
  assert.throws(() => localVideo({ ...p, videoSha256: '0'.repeat(64) }), /checksum/);
  const input = buildInput('instagram', { ...p, text: good }, 'channel', 'https://cdn.example/video.mp4');
  assert.equal(input.text, good);
});

test('pending Farcaster videos and recent receipts have matching, complete HLS packages', () => {
  const { assets } = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/farcaster-hls-assets.json'), 'utf8'));
  const posts = readQueue(path.join(ROOT, 'scripts/viz-farcaster-posts.json')).filter(post => !post.posted || post.videoEmbedUrl);
  assert.ok(posts.length > 0);
  for (const post of posts) {
    const source = String(post.video);
    const receipt = assets.find((asset: { source: string }) => asset.source === source);
    assert.ok(receipt, `Package HLS for ${post.id} before publishing`);
    assert.equal(receipt.playlist, farcasterPlaylistAsset(source));
    assert.equal(receipt.media, receipt.playlist.replace(/\.m3u8$/, '.mp4'));
    assert.equal(receipt.sourceSha256, createHash('sha256').update(fs.readFileSync(localVideo(post))).digest('hex'));
    assert.equal(receipt.streamsUnchanged, true);
    const media = fs.readFileSync(path.join(ROOT, receipt.media));
    const playlist = fs.readFileSync(path.join(ROOT, receipt.playlist), 'utf8');
    assert.equal(createHash('sha256').update(media).digest('hex'), receipt.mediaSha256);
    assert.equal(createHash('sha256').update(playlist).digest('hex'), receipt.playlistSha256);
    assert.equal(media.subarray(4, 8).toString(), 'ftyp');
    assert.ok(playlist.startsWith('#EXTM3U\n') && playlist.includes('#EXT-X-ENDLIST'));
    assert.ok(playlist.split('\n').filter(line => line && !line.startsWith('#')).every(line => line === path.basename(receipt.media)));
    let end = 0;
    for (const range of playlist.matchAll(/BYTERANGE[:=]"?(\d+)@(\d+)/g)) {
      assert.equal(Number(range[2]), end);
      assert.ok(Number(range[1]) > 0);
      end += Number(range[1]);
    }
    assert.equal(end, media.length, `HLS byte ranges must cover the full file for ${post.id}`);
  }
});

test('hosted notes support three-digit second-batch video numbers', () => {
  const old = process.env.VIZ_NOTES_BASE_URL;
  process.env.VIZ_NOTES_BASE_URL = 'https://raw.githubusercontent.com/vedangvatsa/vedang-website/main/public';
  try {
    const p = { ...entry('batch-two'), captionStyle: 'licensed-v2', notesUrl: 'https://veda.ng/viz-notes/140.txt', description: 'Cottonseed oil. Notes https://veda.ng/viz-notes/140.txt' };
    const input = buildInput('youtube', p, 'channel', 'https://cdn.example/video.mp4');
    assert.ok(input.text.includes('/public/viz-notes/140.txt'));
    assert.throws(() => buildInput('youtube', { ...p, notesUrl: 'https://veda.ng/viz-notes/../private.txt' }, 'channel', 'https://cdn.example/video.mp4'), /Invalid public notes/);
  } finally {
    if (old) process.env.VIZ_NOTES_BASE_URL = old; else delete process.env.VIZ_NOTES_BASE_URL;
  }
});

test('direct publishing uses an explicit platform list and validates all selected names', () => {
  assert.deepEqual(configuredDirectPlatforms(''), []);
  assert.deepEqual(configuredDirectPlatforms('mastodon, bluesky, mastodon'), ['mastodon', 'bluesky']);
  assert.deepEqual(configuredDirectPlatforms('all'), DIRECT_PLATFORMS);
  assert.throws(() => configuredDirectPlatforms('youtube'), /Unknown direct platform/);
});

test('concise captions reproduce the requested sample without attribution or injected URLs', () => {
  const expected = 'How the largest populations changed.\n\n2000-2024. The totals count residents, regardless of citizenship. Data source: World Bank.';
  assert.equal(conciseBufferCaption('How the largest populations changed.', 'The totals count residents, regardless of citizenship.', 2000, 2024, 'World Bank'), expected);
  for (const service of ['youtube', 'instagram', 'tiktok']) {
    const p = { ...entry('one'), captionStyle: 'concise-v1', description: expected, text: expected, notesUrl: 'https://veda.ng/viz-notes/01.txt' };
    const input = buildInput(service, p, 'channel', 'https://cdn.example/video.mp4');
    assert.equal(input.text, expected);
  }
  assert.throws(() => validateConciseBufferCaption(expected + '\nMusic by Artist'), /extra notes/);
});

test('source labels use archived provider metadata rather than a World Bank default', () => {
  assert.equal(sourceCredit({ sourceOrganization: 'World Telecommunication/ICT Indicators Database, International Telecommunication Union (ITU)' }), 'ITU');
  assert.equal(sourceCredit({ sourceOrganization: 'ILO Modelled Estimates database, International Labour Organization (ILO)' }), 'ILO');
  assert.equal(sourceCredit({ sourceOrganization: 'Food and Agriculture Organization of the United Nations (FAO)' }), 'FAO');
  assert.equal(sourceCredit({ sourceOrganization: 'Country official statistics, National Statistical Organizations and/or Central Banks; National Accounts data files, OECD; Staff estimates, World Bank (WB)' }), 'OECD, World Bank, national statistics and central banks');
  assert.throws(() => sourceCredit({}), /no source organization/);
  assert.throws(() => sourceCredit({ sourceOrganization: 'Unknown provider' }), /Unrecognized provider/);
  const caption = conciseBufferCaption('Internet use.', 'People who used the internet.', 2000, 2024, 'ITU');
  assert.ok(caption.endsWith('Data source: ITU.'));
  assert.ok(!caption.includes('World Bank'));
  validateCaption('instagram', caption);
});

test('caption limits count URLs, graphemes and Farcaster UTF-8 bytes appropriately', () => {
  assert.equal(captionLength('x', 'https://example.com/' + 'a'.repeat(400)), 23);
  assert.equal(captionLength('bluesky', 'e\u0301'), 1);
  assert.equal(captionLength('farcaster', 'é'), 2);
  assert.throws(() => validateCaption('x', 'a'.repeat(281)), /281\/280/);
  assert.throws(() => validateCaption('linkedin', 'Every value cross-checked, zero mismatches.'), /banned/);
});

test('Buffer and native dry-runs make no network requests or queue writes', async () => {
  const files = Object.keys(LIMITS).map(p => path.join(ROOT, 'scripts', `viz-${p}-posts.json`));
  const hashes = () => files.map(f => createHash('sha256').update(fs.readFileSync(f)).digest('hex'));
  const before = hashes();
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Unexpected network request'); };
  try {
    for (const p of PLATFORMS) await runPlatform(p, [], true);
    for (const p of ['linkedin', 'x', 'bluesky', 'facebook', 'threads', 'tumblr', 'mastodon', 'farcaster']) await runNative(p, true);
  } finally { globalThis.fetch = original; }
  assert.deepEqual(hashes(), before);
});

test('public media configuration rejects non-HTTPS and traversal', () => {
  assert.throws(() => publicVideoUrl({ ...entry('one'), publicVideoUrl: 'http://example.com/video.mp4' }), /HTTPS/);
  assert.throws(() => publicThumbnailUrl({ ...entry('one'), publicThumbnailUrl: 'http://example.com/thumb.png' }), /HTTPS/);
  const old = process.env.VIZ_MEDIA_BASE_URL;
  process.env.VIZ_MEDIA_BASE_URL = 'https://cdn.example';
  try {
    assert.throws(() => publicVideoUrl({ ...entry('one'), video: '../outside.mp4' }), /Invalid video path/);
    assert.throws(() => publicThumbnailUrl({ ...entry('one'), thumbnail: '../outside.png' }), /Invalid thumbnail path/);
    assert.equal(publicThumbnailUrl(entry('one')), undefined);
  }
  finally { if (old) process.env.VIZ_MEDIA_BASE_URL = old; else delete process.env.VIZ_MEDIA_BASE_URL; }
});

test('Buffer dry-run validates unresolved entries without reconciling or changing them', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viz-dry-run-'));
  const file = path.join(dir, 'tiktok.json');
  const previousFile = process.env.TT_POSTS_FILE;
  const originalFetch = globalThis.fetch;
  process.env.TT_POSTS_FILE = file;
  globalThis.fetch = async () => { throw new Error('Dry-run must not contact Buffer'); };
  try {
    for (const state of ['submitted', 'publishing', 'uncertain', 'failed'] as const) {
      const posts = [{ ...entry('unresolved'), state, bufferPostId: 'existing-post', video: 'scripts/viz-assets/videos/01-population-2000-2024.mp4' }];
      const contents = JSON.stringify(posts);
      fs.writeFileSync(file, contents);
      await runPlatform(PLATFORMS[2], [], true);
      assert.equal(fs.readFileSync(file, 'utf8'), contents);
      assert.throws(() => selectDue(posts, new Date('2026-09-28T03:30:00Z')), /reconcile/);
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (previousFile === undefined) delete process.env.TT_POSTS_FILE;
    else process.env.TT_POSTS_FILE = previousFile;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Mastodon waits for processed media and uses multipart video + idempotent status', async () => {
  process.env.MASTODON_INSTANCE = 'https://mastodon.example';
  process.env.MASTODON_ACCESS_TOKEN = 'test-token';
  const { uploadMedia, postStatus } = await import('./mastodon-scheduled-executor.js');
  const original = globalThis.fetch;
  const requests: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = async (url, init: RequestInit = {}) => {
    requests.push({ url: String(url), init });
    if (requests.length === 1) {
      assert.ok(init.body instanceof FormData);
      assert.equal((init.body.get('file') as Blob).type, 'video/mp4');
      return Response.json({ id: 'media', url: null }, { status: 202 });
    }
    if (requests.length === 2) return Response.json({ id: 'media', url: 'https://cdn.example/video.mp4' });
    assert.deepEqual(JSON.parse(String(init.body)).media_ids, ['media']);
    assert.equal((init.headers as Record<string, string>)['Idempotency-Key'], 'viz-test');
    return Response.json({ id: 'status', url: 'https://mastodon.example/@vedangvatsa/status' });
  };
  try {
    const media = await uploadMedia(path.join(ROOT, 'scripts/viz-assets/videos/01-population-2000-2024.mp4'), 'Population');
    let receipt: { id: string; url?: string } | undefined;
    assert.equal(await postStatus('Population', media, 'viz-test', post => { receipt = post; }), 'status');
    assert.equal(receipt?.url, 'https://mastodon.example/@vedangvatsa/status');
    assert.equal(requests.length, 3);
    assert.ok(requests[1].url.endsWith('/api/v1/media/media'));
  } finally { globalThis.fetch = original; }
});

test('Threads publishes a VIDEO container only after FINISHED', async () => {
  process.env.THREADS_USER_ID = 'test-user';
  process.env.THREADS_ACCESS_TOKEN = 'test-token';
  const { postViaGraphAPI } = await import('./threads-scheduled-executor.js');
  const original = globalThis.fetch;
  let step = 0;
  globalThis.fetch = async (url, init: RequestInit = {}) => {
    step++;
    const parsed = new URL(String(url));
    if (step === 1) {
      assert.equal(parsed.searchParams.get('media_type'), 'VIDEO');
      assert.equal(parsed.searchParams.get('video_url'), 'https://cdn.example/test.mp4?version=1');
      return Response.json({ id: 'container' });
    }
    if (step === 2) return Response.json({ status: 'FINISHED' });
    assert.equal(parsed.searchParams.get('creation_id'), 'container');
    assert.equal(init.method, 'POST');
    return Response.json({ id: 'published' });
  };
  try { assert.equal(await postViaGraphAPI('Test', 'https://cdn.example/test.mp4?version=1'), 'published'); }
  finally { globalThis.fetch = original; }
  assert.equal(step, 3);
});

test('Tumblr sends native NPF video multipart and preserves a 64-bit string ID', async () => {
  for (const key of ['TUMBLR_CONSUMER_KEY', 'TUMBLR_CONSUMER_SECRET', 'TUMBLR_ACCESS_TOKEN', 'TUMBLR_ACCESS_SECRET', 'TUMBLR_BLOG_NAME']) process.env[key] = 'test-value';
  const { publishVideo } = await import('./tumblr-scheduled-executor.js');
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, init: RequestInit = {}) => {
    assert.ok(init.body instanceof Uint8Array);
    const multipart = Buffer.from(init.body).toString('latin1');
    assert.ok(multipart.includes('name="json"\r\nContent-Type: application/json'));
    assert.ok(!multipart.includes('name="json"; filename='));
    const data = JSON.parse(multipart.match(/name="json"\r\nContent-Type: application\/json\r\n\r\n([^\r]+)\r\n/)![1]);
    assert.equal(data.state, 'published');
    assert.equal(data.content[0].type, 'video');
    assert.equal(data.content[0].media.identifier, 'video');
    assert.ok(multipart.includes('name="video"; filename="01-population-2000-2024.mp4"'));
    assert.ok(multipart.includes('Content-Type: video/mp4'));
    return Response.json({ response: { id: '90071992547409931' } }, { status: 201 });
  };
  try { assert.equal(await publishVideo(path.join(ROOT, 'scripts/viz-assets/videos/01-population-2000-2024.mp4'), 'Test', ['data']), '90071992547409931'); }
  finally { globalThis.fetch = original; }
});

test('Threads reports terminal container failures before any publish request', async () => {
  const { postViaGraphAPI, ThreadsContainerError } = await import('./threads-scheduled-executor.js');
  const original = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = async (url) => {
    requests.push(String(url));
    if (requests.length === 1) return Response.json({ id: 'rejected-container' });
    return Response.json({ status: 'ERROR', error_message: 'Unable to download video' });
  };
  try {
    await assert.rejects(postViaGraphAPI('Test', 'https://cdn.example/test.mp4'), (err: unknown) => {
      assert.ok(err instanceof ThreadsContainerError);
      assert.equal(err.containerId, 'rejected-container');
      assert.equal(err.publishAttempted, false);
      assert.match(err.message, /Unable to download video/);
      return true;
    });
    assert.equal(requests.length, 2);
    assert.ok(requests.every(url => !url.includes('/threads_publish')));
  } finally { globalThis.fetch = original; }
});

test('Farcaster includes the video embed and never downgrades to text-only in the viz adapter', async () => {
  process.env.NEYNAR_API_KEY = 'test-key';
  process.env.NEYNAR_SIGNER_UUID = 'test-signer';
  const { publish } = await import('./native-viz-scheduled-executor.js');
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, init: RequestInit = {}) => {
    assert.deepEqual(JSON.parse(String(init.body)).embeds, [{ url: 'https://cdn.example/video.m3u8' }]);
    return Response.json({ cast: { hash: `0x${'1'.repeat(40)}` } });
  };
  try {
    assert.equal(await publish('farcaster', entry('one'), '/unused.mp4', 'https://cdn.example/video.m3u8'), `0x${'1'.repeat(40)}`);
    await assert.rejects(publish('farcaster', entry('two'), '/unused.mp4'), /public HLS/);
    await assert.rejects(publish('farcaster', entry('three'), '/unused.mp4', 'https://cdn.example/video.mp4'), /public HLS/);
  } finally { globalThis.fetch = original; }
});

test('Facebook retries early status visibility errors without uploading the video twice', async () => {
  const { uploadVideo } = await import('./facebook-scheduled-executor.js');
  const { Response: FetchResponse } = await import('node-fetch');
  let uploads = 0;
  let reads = 0;
  const request = async (_url: any, init: any = {}) => {
    if (init.method === 'POST') {
      uploads++;
      return new FetchResponse(JSON.stringify({ id: 'fb-video' }), { status: 200 });
    }
    reads++;
    if (reads === 1) return new FetchResponse(JSON.stringify({ error: { code: 100 } }), { status: 400 });
    return new FetchResponse(JSON.stringify({ status: { video_status: 'ready', publishing_phase: { publish_status: 'published' } } }), { status: 200 });
  };
  const id = await uploadVideo(path.join(ROOT, 'scripts/viz-assets/videos/01-population-2000-2024.mp4'), 'Population', request, async () => {});
  assert.equal(id, 'fb-video');
  assert.equal(uploads, 1);
  assert.equal(reads, 2);
});
