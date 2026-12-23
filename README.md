# Hoàng Đức Long — Portfolio

Personal portfolio for Hoàng Đức Long (full-stack AI engineer). Built with **Astro 5**. The design is called **Six tones**: "Long" is a real word in all six Vietnamese tones, the page has six sections, and each section takes one. Draw a line across the name in the hero and the page tells you which tone you drew. Fully static, EN/VI i18n, auto-deploys to GitHub Pages on every push to `master`. Design rules: `docs/design-guidelines.md`.

## Stack

| Layer | Technology |
|---|---|
| Framework | Astro 5 (static output) |
| Home page | Static HTML + one framework-free script (`src/scripts/tones-home.ts`, `tone-voice.ts`); tone data in `src/data/tones.ts` |
| Dormant | Guardrail Story canvas, Metamorphosis canvas, Vue/R3F 3D islands (not on any page) |
| Styling | Tailwind CSS v3 over CSS tokens (`src/styles/tokens.css`), light only |
| Animation | CSS scroll-driven animations + SVG |
| Fonts | Phudu, Be Vietnam Pro, Playwrite VN, JetBrains Mono via @fontsource (self-hosted) |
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
    ├── components/
    │   ├── astro/                 ← zero-JS Astro components
    │   └── react/                 ← interactive React islands
    ├── layouts/
    ├── pages/
    └── styles/
```

## Deploy Setup (one-time manual step)

1. Go to repository **Settings → Pages → Source** → select **"GitHub Actions"**
2. Push to `master` — the workflow at `.github/workflows/deploy.yml` handles the rest
3. Site is live at `https://duclong06.github.io`

## Post-deploy Checklist

- [ ] Smoke test: `/`, `/vi/`, `/projects/*`, `/cv.pdf`, `/sitemap-index.xml`, `/robots.txt`
- [ ] 404 page renders for unknown routes
- [ ] Story plays on `/` and `/vi/`; prev / pause / next work; readable at 390px
- [ ] Lang toggle preserves current path
- [ ] OG preview valid (LinkedIn Post Inspector)
- [ ] Lighthouse ≥ 95 on live URL
- [ ] `git tag v1.0.0 && git push --tags`

## References

- Plan: `plans/260414-0955-portfolio-redesign-astro/`
- Brainstorm: `plans/reports/brainstormer-260414-0955-portfolio-redesign.md`

## License

MIT — Hoàng Đức Long, 2026
