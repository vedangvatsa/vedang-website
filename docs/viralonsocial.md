# viralonsocial.xyz

Standalone product app for the viral post browser (X outlier feed + Reddit 100k+ scrape). Lives in `apps/viralonsocial/` and deploys to the Cloudflare Worker **`viralonsocial`** — separate from **`veda-ng`**.

The old local experiment on veda.ng (`docs/viral-local.md`) is unchanged and still gitignored on the main site.

## Local dev

From the repo root (after `npm ci`):

```bash
export VIRAL_X_FEED_URL='https://…'
npm run build:viral-x
npm run build:viral-reddit -- "/path/to/Reddit posts-….zip"
npm run build:viral
npm run dev:viralonsocial
```

Open **http://127.0.0.1:3001/** (X). Reddit: **/?platform=reddit** or `/reddit`. `/viral` redirects to `/`.

Dev uses **webpack** (`next dev --webpack`) so the app does not pick up the parent veda.ng `src/middleware.ts` in this monorepo.

Copy data from the veda.ng experiment: `cp -R public/data/viral apps/viralonsocial/public/data/` (gitignored, can be large).

## Deploy

1. Move DNS for `viralonsocial.xyz` to Cloudflare (zone in account `98dc3d9d6a9efe3231032ff064ac0a01`).
2. Add `routes` in `apps/viralonsocial/wrangler.jsonc` for `viralonsocial.xyz/*` and `www.viralonsocial.xyz/*`.
3. `npm run build:viralonsocial && npm run build:viralonsocial:worker && npm run deploy:viralonsocial`

Until DNS is set, use the `workers.dev` URL from deploy output.

## Not included

- Paywall / auth
- Automated data sync in CI (run `npm run build:viral` locally before worker build)
- Removing veda.ng gitignored `/viral` sources (optional cleanup later)
