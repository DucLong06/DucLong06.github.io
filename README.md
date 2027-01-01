# Hoàng Đức Long — Portfolio

Personal portfolio for Hoàng Đức Long (full-stack AI engineer). Built with **Astro 5**. Dark graphite with one cobalt accent, Mona Sans, and a home page that is one scroll-driven 3D world. Fully static, EN/VI i18n, auto-deploys to GitHub Pages on every push to `master`. Design rules: `docs/design-guidelines.md`.

## Stack

| Layer | Technology |
|---|---|
| Framework | Astro 5 (static output) |
| Home page | Ten stations in one three.js world: `src/scripts/world/` (core, camera, walk, lights, quality) and `src/scripts/world/stations/<id>/`. The character is in `src/scripts/stage/`. All text is static HTML in `src/components/astro/`; without JavaScript or WebGL the same page shows the stills in `public/story/` |
| Styling | Tailwind CSS v3 over CSS tokens (`src/styles/tokens.css`), home page in `src/styles/world.css` |
| Animation | three.js, loaded after the page; a still per station for reduced motion, the flat page for data saving or under 3 GB of memory; there the bar offers "Turn on motion" |
| Fonts | Mona Sans, JetBrains Mono (code) via @fontsource (self-hosted) |
| Checks | `npm run typecheck`, `npm run build` |
| OG image | `scripts/og-image.svg` rendered by resvg at build time |
| i18n | Astro native i18n (EN default, `/vi/` prefix) |
| Deployment | GitHub Actions → GitHub Pages native |

## Dev Commands

```bash
# Use correct Node version
nvm use          # reads .nvmrc → 20.19.0

# Install dependencies
npm install

# Start dev server (http://localhost:4321)
npm run dev

# Production build → ./dist
npm run build

# Preview production build locally
npm run preview
```

## Content Update Flow

All content lives in `src/content/` as Markdown/YAML with Zod-validated frontmatter:

```
src/content/
├── profile/main.yaml       ← name, headline, social links
├── experience/*.md         ← work history (`highlights` = EN/VI list on the home page, body = long notes)
├── projects/*.md           ← project detail pages
├── papers/*.md             ← publications / research
├── skills/main.yaml        ← skill groups
└── about/
    ├── bio.en.md
    └── bio.vi.md
```

CV facts without a collection (awards, education, open source) are in `src/data/cv-extras.ts`.

Edit any `.md` or `.yaml` file → `git push master` → GitHub Action builds and deploys in ~3–5 min → live at `https://duclong06.github.io`.

To update CV: export Google Docs → PDF → replace `public/cv.pdf`. The download button only appears when that file exists.

## Project Structure

```
DucLong06.github.io/
├── .github/workflows/deploy.yml   ← GH Actions deploy pipeline
├── .nvmrc                         ← Node 20.19.0
├── astro.config.mjs
├── tailwind.config.js
├── tsconfig.json
├── public/
│   ├── .nojekyll                  ← disables GH Pages Jekyll processing
│   ├── cv.pdf
│   └── og-image.png
└── src/
    ├── content.config.ts          ← Zod schemas
    ├── content/                   ← all site content (markdown + yaml)
    ├── components/astro/          ← page sections and layout parts
    ├── scripts/world/             ← the 3D world of the home page
    ├── layouts/
    ├── pages/
    └── styles/
```

## The 3D World

Scrolling is ordinary scrolling. Each station is a tall section with a pinned text panel; `scroll.ts` turns the scroll position into story progress, and `director.ts` moves one camera through all stations. A station is one folder that exports `create(kit)` and returns its objects, its camera shots, `direct()` (what the character does) and `update()` (everything else). See `types.ts`.

Everything drawn is a function of progress, ambient time and the time of a click, so scrolling back gives the same picture. No integration, `Math.random` or `Date` in a station; `motion.ts` has springs, throws, bounces and `record` for simulations.

To add one: a place in `registry.ts`, a folder in `stations/`, a section with the same `data-station`, then the stills.

```bash
npm run dev
URL=http://127.0.0.1:4321/ node scripts/story-stills.mjs rag:0.05,0.3,0.55 --out /tmp/rag   # PNGs of moments; --phone, --vi
URL=http://127.0.0.1:4321/ node scripts/story-stills.mjs --fallback                         # rewrites public/story/*.webp
URL=http://127.0.0.1:4321/ node scripts/story-stills.mjs --fps                              # frame times over one scroll
node --experimental-strip-types scripts/motion-check.ts                                    # the physics helpers
```

These need Google Chrome and Node 22. In development, `/?station=rag&p=0.45` freezes one moment.

## Deploy Setup (one-time manual step)

1. Go to repository **Settings → Pages → Source** → select **"GitHub Actions"**
2. Push to `master` — the workflow at `.github/workflows/deploy.yml` handles the rest
3. Site is live at `https://duclong06.github.io`

## Post-deploy Checklist

- [ ] Smoke test: `/`, `/vi/`, `/projects/*`, `/cv.pdf`, `/sitemap-index.xml`, `/robots.txt`
- [ ] 404 page renders for unknown routes
- [ ] `/` and `/vi/` read well at 390px; the world loads, scrolls and pauses
- [ ] Lang toggle preserves current path
- [ ] OG preview valid (LinkedIn Post Inspector)
- [ ] Lighthouse ≥ 95 on live URL
- [ ] `git tag v1.0.0 && git push --tags`

## References

- Plan: `plans/260414-0955-portfolio-redesign-astro/`
- Brainstorm: `plans/reports/brainstormer-260414-0955-portfolio-redesign.md`

## License

MIT — Hoàng Đức Long, 2026
