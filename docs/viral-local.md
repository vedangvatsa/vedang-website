# /viral (local only on veda.ng)

X + Reddit top-post browser. **Not on veda.ng production.** The product app is **`apps/viralonsocial`** for **viralonsocial.xyz** — see [viralonsocial.md](./viralonsocial.md).

## Run locally

```bash
# X data (set feed URL once per machine)
export VIRAL_X_FEED_URL='…'   # paginated JSON API, minx=5
node scripts/build-viral-x.mjs

# Reddit data (from Downloads zip or CSV path)
python3 scripts/build-viral-reddit.py "/path/to/Reddit posts-….zip"

npm run dev
# http://127.0.0.1:3000/viral
# http://127.0.0.1:3000/viral?platform=reddit
```

Files live under `src/app/viral/`, `src/components/viral*`, `src/lib/viral.ts`, `public/data/viral/`, and `scripts/build-viral-*`. They are listed in `.gitignore` so a normal commit/deploy does not pick them up.

## Ship later (checklist)

1. Remove the **“Local-only /viral experiment”** block from `.gitignore`.
2. Wire the route into the site (re-apply if missing):
   - `package.json`: `build:viral-x`, `build:viral-reddit`, `build:viral`
   - `src/lib/metadata.ts`: `pageMetadata.viral`
   - `src/app/sitemap.ts`: `/viral` entry
   - `routes.config.mjs`: optional `/viralreddit` → `/viral?platform=reddit`
3. Regenerate data (`npm run build:viral`) and confirm `public/data/viral/` size is OK for the Worker bundle (~10MB).
4. `npm run build`, then deploy per `docs/deployment.md`.

## Drop the experiment

Delete the ignored paths above, remove the `.gitignore` block, and delete this file.