# Vedang Vatsa — Infographic & Design Guide

## Brand Visual Identity

### Color Palette
- **Primary Background**: Clean white (#ffffff)
- **Text**: Near-black (#37352f) for headings, muted foreground for body text
- **Accent Colors**: Primary brand color, plus curated hues per essay (e.g., hsl(210 90% 40%) for blue, hsl(160 80% 35%) for green)
- **Borders**: Light gray (#e3e3e0) for cards, charts, and separators
- **Highlights**: Red hsl(0 70% 50%) for negative/decline, green hsl(160 80% 35%) for positive/growth, amber hsl(45 80% 50%) for neutral/transition
- **Avoid**: Pure neon colors, garish primary colors, dark/black backgrounds

### Typography
- **Headings**: Bold, clean sans-serif (Inter, SF Pro, or similar)
- **Body**: Regular weight, high contrast against light backgrounds
- **Numbers/Stats**: Extra bold, oversized — numbers are visual anchors
- **Chart labels**: text-xs (12px) for axis labels, text-[10px] for source attribution, text-[11px] for data labels
- **Minimum text size**: Always readable at mobile resolution

### Layout Principles
- **Light mode always** — every infographic and chart uses a light/white background
- **Generous whitespace** — never cramped, let elements breathe
- **Visual hierarchy**: One clear focal point per image
- **Aspect ratio**: 800×400 for essay hero SVGs, 1:1 (1080×1080) for social posts
- **No stock photos** — always custom-generated or data-driven visuals
- **Colored left borders** (3px) to categorize layers in market maps and multi-section charts

## Chart Component Standards

### Essay inline charts (static assets)
Essay MDX should use `<Figure src="/images/essays/charts/…">` or hero SVGs under `public/images/essays/`. To regenerate chart images after editing a legacy chart component: `node scripts/generate-chart-export-bundle.mjs`, run the dev server, then `npx tsx scripts/capture-essay-charts.mts` and `node scripts/replace-mdx-charts-with-figures.mjs` (usually only the first step is needed if prose already references figures).

### React Chart Components (legacy / export source only)
Legacy chart components in `src/components/mdx/*-charts.tsx` are export sources, not rendered in published essays. They follow these rules when maintained:
- **File location**: `src/components/mdx/{essay-slug}-charts.tsx`
- **Directive**: Must include `'use client'` at top
- **Container**: `<figure className="not-prose my-10 w-full rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/20 overflow-hidden">`
- **Title**: `text-lg md:text-xl font-bold tracking-tight` in `#37352f`
- **Subtitle**: `text-xs text-muted-foreground uppercase tracking-widest font-semibold`
- **Source line**: `text-[10px] text-muted-foreground/60` at bottom of chart
- **Bar fills**: Use `opacity: 0.6` or `0.65` for bar chart fills
- **Background tints**: Use color + `'08'` or `'10'` suffix for light tinted backgrounds
- **Registration**: Import in `src/app/[slug]/page.tsx` and add to MDXRemote `components` map

### Chart Types
| Type | Use For | Example |
|------|---------|---------|
| Horizontal bar chart | Growth over time, rankings | AINewsSiteGrowth, ApiTrafficChart |
| Split comparison card | Binary contrasts (true vs false) | MisinfoSpreadChart |
| Timeline with dots | Historical arcs, evolution | GUITimeline |
| Market map with layers | Competitive landscape, stack layers | ZeroUIMarketMap |
| Stat grid (3-4 cols) | Partisan breakdown, category comparison | MediaTrustChart |
| Data table in Callout | Multi-dimension comparison | Simulation cost table |

## Infographic Types (Social Media)

### 1. Data Stat Cards
**Use for**: Single striking statistic with context
**Structure**:
- Large number (60-80pt equivalent) as focal point
- One-line context below
- Source attribution in bottom corner
- Brand watermark (veda.ng) discretely placed
- **Light background** with subtle accent color

### 2. Comparison/Contrast Cards
**Use for**: Before/after, old vs new, expectation vs reality
**Structure**:
- Split layout (left vs right or top vs bottom)
- Contrasting accent colors for each side
- Clear labels
- Optional connecting element (arrow, vs symbol)
- **Light background** with colored borders

### 3. List/Framework Cards
**Use for**: Top 5 reasons, 3-step frameworks, key findings
**Structure**:
- Numbered or bulleted list
- Each item has a short title + one-line explanation
- Consistent formatting across items
- Header establishing the topic

### 4. Quote/Insight Cards
**Use for**: Key observations, essay highlights, provocative claims
**Structure**:
- Large quotation or insight text
- Attribution or source
- Optional subtle background graphic
- Brand watermark

### 5. Process/Flow Diagrams
**Use for**: How something works, timeline of events, causal chains
**Structure**:
- Linear flow (left-to-right or top-to-bottom)
- Connected nodes with labels
- Arrows or lines showing progression
- Clear start and end points

## Content + Image Pairing Rules

### For Social Posts (LinkedIn, X, Bluesky, Facebook, Tumblr)

1. **Every post should have a unique image** — never reuse the same image across topics
2. **Image must reinforce the post's core message** — not just be decorative
3. **Text on image should NOT duplicate the post caption** — it should complement it
4. **Image should be self-contained** — understandable without reading the post
5. **Include veda.ng watermark** when promoting a specific tool

### For Essay Promotions

When promoting an essay via short-form post:
- **Hook**: One provocative line from the essay (not the title)
- **Image**: A data visualization or key framework from the essay
- **CTA**: "Full essay: veda.ng/essays/{slug}"
- **Never quote more than 2 sentences** from the essay

### For Tool Promotions (LIT, Swarm Prediction, etc.)

- **Show the tool in action** — screenshot or generated preview of the output
- **Include the URL prominently** in the image itself
- **Focus on the outcome**, not the feature list

## Image Asset Locations

### Generated Assets
- `scripts/thread-assets/` — Social post images (PNG)
- `public/images/swarm/` — Swarm prediction tool assets
- `public/images/press/` — Press and media assets
- `public/images/icon.png` — Vedang's profile photo

### Naming Convention
```
{topic}_{variant}_{timestamp}.png
```
Examples:
- `agentic_1_hook_1774395147440.png`
- `psych_dunning_kruger_1774433342426.png`
- `smart_employees_1774435123593.png`

## Post Content Templates

### Hook + Insight + CTA (Primary Format)
```
[Provocative opening statement or counter-intuitive fact]

[2-3 sentences expanding with specific data or examples]

[Link to tool/essay]
```

### Question + Answer + Link
```
[Rhetorical question most people get wrong]

[The actual answer with evidence]

[Link]
```

### Observation + Implication
```
[Something everyone sees but nobody talks about]

[What this actually means for the future]
```

## Platform-Specific Image Requirements

| Platform | Aspect Ratio | Max File Size | Format | Notes |
|----------|-------------|---------------|--------|-------|
| LinkedIn | 1.91:1 or 1:1 | 5MB | PNG/JPG | 1:1 performs best in feed |
| X | 16:9 or 1:1 | 5MB | PNG/JPG | Multiple images possible |
| Bluesky | Any | 1MB | PNG/JPG | Compress before upload |
| Facebook | 1.91:1 or 1:1 | 4MB | PNG/JPG | Square works best |
| Dev.to | 1000px wide | N/A | N/A | Header image via URL |
| Hashnode | 1600×840 | N/A | N/A | Cover image |
| Tumblr | Any | 20MB | PNG/JPG/GIF | Photo posts perform best |

## Quality Checklist

Before publishing any visual content:
- [ ] Light background (white or light gray, NOT dark)
- [ ] Text is readable at mobile resolution
- [ ] No spelling errors in image text
- [ ] No AI slop phrases in image text
- [ ] No em-dashes anywhere in text
- [ ] Numbers/stats are accurate and verified against primary sources
- [ ] All sources are hyperlinked where possible
- [ ] veda.ng watermark present (if promoting tools)
- [ ] Image complements post text, doesn't duplicate it
- [ ] File size appropriate for target platform
- [ ] Unique image (not reused from another post)
- [ ] Chart components registered in page.tsx
- [ ] SVG has explicit width and height attributes
- [ ] SVG passes `xmllint --noout` validation
- [ ] No unescaped `&` in SVG text elements

## OG Image Design Guidelines

### General Pattern
OG images for tool and project pages should follow a split-layout pattern with a terminal or product card on the right.

### Layout
- **Size**: 1200x630px (Next.js `opengraph-image` convention)
- **Background**: Light off-white (#f8fafc), never dark
- **Left side**: Large title (up to 112px bold, smaller when a line is long), subtitle (36px), URL (40px bold, smaller on long paths). All left-side type is near-black (#0f172a). No edge bar.
- **Right side**: Terminal or product card (440px wide, 400px tall, rounded 16px, light gray fill #f1f5f9, 2px border #cbd5e1)

### Terminal Card
- Traffic light dots (red #ff5f56, yellow #ffbd2e, green #27c93f) at top
- Command line in indigo (#6366f1)
- Output lines in green (#16a34a) to show success
- Font size 26px for readability at small previews

### Typography
- Use Inter Bold for titles, Inter Regular for subtitles
- Title in two lines if long (e.g., "AI Discovery" / "Standards")
- Both title lines, the subtitle, and the URL are near-black (#0f172a)
- Indigo stays on terminal commands only, not on the left-side type

### Color Palette
- Background: #f8fafc
- Left-side type (title, subtitle, URL): #0f172a (near-black)
- Terminal command: #6366f1 (indigo)
- Terminal success: #16a34a (green)
- Card fill: #f1f5f9
- Card border: #cbd5e1

### Implementation
- Each page has its own `opengraph-image.tsx` in its route directory
- Uses `next/og` `ImageResponse` for dynamic generation
- Fonts loaded from `public/fonts/Inter-Bold.ttf` and `public/fonts/Inter-Regular.ttf`
- No external font dependencies (keeps OG generation fast and reliable)

### What to Avoid
- No dark backgrounds
- No small text (everything must be readable at 200px width)
- No complex graphics that break at small sizes
- No em-dashes or colons in OG image text
- No AI slop phrases

## SVG Technical Requirements

All SVGs in `public/images/essays/` must meet these technical standards:

### Mandatory Attributes
- **Root `<svg>` element** must include explicit `width` and `height` attributes matching the viewBox dimensions
- Example: `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="320" viewBox="0 0 900 320">`
- Without these, browsers that load SVGs via `<img>` tags may not render them

### XML Validation
- All SVGs must pass `xmllint --noout` with zero errors
- **No unescaped `&`** in text elements — use `&amp;` instead (e.g., `COMPUTE &amp; INFERENCE`)
- **No duplicate attributes** on any element (e.g., two `y` attributes on a `<rect>`)
- Unescaped `&` in XML comments is technically valid but should be avoided for consistency

### Validation Command
```bash
find public/images -name "*.svg" -exec xmllint --noout {} \;
```
Zero output = all valid. Any errors must be fixed before committing.

### Common Pitfalls
| Issue | Symptom | Fix |
|-------|---------|-----|
| Missing width/height | SVG renders as 0×0 or tiny in some browsers | Add width/height matching viewBox |
| Unescaped `&` | Broken image icon in browser | Replace `&` with `&amp;` |
| Duplicate attributes | Browser uses first value, ignores second | Remove the duplicate |
| Google Fonts @import in SVG | Fonts fail when loaded via `<img>` (sandboxed) | Use system fonts or embed font data |
