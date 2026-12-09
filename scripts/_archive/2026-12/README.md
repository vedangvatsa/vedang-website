# Scripts archive (December 2026)

One-off research scrapers, SEO ping experiments, infographic generators, syndication mass-publishers, applied codemods, and retired platform executors moved out of the active `scripts/` tree per the c862c796 audit. Each subdirectory keeps the original filenames.

**Not archived (still active):** GitHub Actions schedulers, viz publishing graph, `npm run build` / `lint:slop` generators, `backlink:matrix` / `backlink:ping`, `build-blink-pool.ts`, `smm-boost*`, `hashnode-api`, `x-discover*`, queue JSON for live platforms, and `viz-assets/`.

**Restored instead of archiving:** `scripts/lib/essay-chart-slug.mjs` (chart export pipeline dependency).

| Cluster | Purpose |
|---------|---------|
| `web3-consulting-scrape/` | Web3 / OpenAlex / consulting backfills and PDF scrapers |
| `mass-ping-experiments/` | Mass ping / backlink experiments (not `mass-1000-backlink-indexer.ts`) |
| `make-infographics/` | One-time Satori/resvg social infographic generators |
| `inject-add-codemods/` | Applied queue / essay inject and crosslink one-shots |
| `syndication-mass-publishers/` | WordPress, Paragraph, Telegraph mass publish tools |
| `scrapers-hardcoded/` | Playwright scrapers with hardcoded local paths |
| `inactive-platform-executors/` | Hive, Steem, standalone TikTok/Buffer TikTok, Tumblr essay (not in CI) |
| `content-codemods/` | Course MDX / glossary / physics viz append one-shots |
| `research-metrics-oneoffs/` | Ad-hoc analytics / metrics fetch scripts |
| `misc-dead-oneoffs/` | Voice demos, gap fillers, local watchdogs, misc experiments |

Deleted from active tree (not worth archiving): `agentic_script.txt` (scratch notes).

## Second pass (`second-pass/`)

Follow-up to commit `e5be9d1` / uncertain-script review. Moved manual-only tools out of the active tree; deleted stale experiment outputs (ping/backlink reports, scrape checkpoints, filter scratch files). **Not touched:** CI executors, viz publishing graph (`generate-viz-queues`, `viz-captions`, `mux-viz-music`, `check-viz-media`), `build-viral-*` (see `docs/viral-local.md`), queue JSON, comment logs, `linkedin-targets.json`, `farcaster-hls-assets.json`.

| Subdirectory | Contents |
|--------------|----------|
| `manual-audits/` | `seo-audit.mjs`, `run-audit.ts`, `audit-page-layout.mjs` (local Playwright/HTTP audits; no workflow refs) |
| `manual-x-posting/` | `x-post-*-now.ts`, `x-quote-viral-now.ts`, `validate-thread-standards.mjs` |
| `linkedin-playwright/` | `linkedin-bulk-schedule.ts` (superseded by API executor; see `LINKEDIN_SCHEDULER_README.md`) |
| `viz-batch-oneoffs/` | Batch-2 concise caption apply/export/prepare/extend/import one-shots |
| `oauth-oneoffs/` | `linkedin-oauth.mjs`, `threads-auth.ts` (use `meta-auth.ts`, `tiktok-oauth.ts`, `x-authorize.ts` for renewal) |
| `misc/` | `render_binary_search_explainer.py` (draft explainer, not queued) |

**Kept active:** `platform-isolation.test.mjs` (covers `report-platform-outcomes.mjs` used in Actions), `meta-auth.ts`, `tiktok-oauth.ts`, `x-authorize.ts`, `build-viral-x.mjs` / `build-viral-reddit.py`.

**Deleted (ephemeral JSON, ~4.4 MB):** `mass-*-ping-results.json`, `mega-10000-ping-results.json`, `archive-snapshot-results.json`, `x-top-tweets.json`, `.gmaps-checkpoint.json`, `glossary_progress.json`, `bluesky-posts.filtered.json`, `all-backlinks-created.json`, `github-gist-backlinks.json`. `mass-1000-backlink-indexer.ts` will recreate `mass-1000-ping-results.json` on the next `backlink:ping` run.

**`scripts/package.json` deps removed** (only archived consumers): `@resvg/resvg-js`, `playwright`, `satori`, `wav`.