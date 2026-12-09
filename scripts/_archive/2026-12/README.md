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