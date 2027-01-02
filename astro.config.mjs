import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://duclong06.github.io — user site, deploys to `/`, no base config needed
export default defineConfig({
  site: 'https://duclong06.github.io',
  output: 'static',
  build: {
    assets: 'assets',
    inlineStylesheets: 'auto',
  },
  image: {
    service: { entrypoint: 'astro/assets/services/sharp' },
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'vi'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap(),
  ],
  // Astro 5 whitespace handling; the v7 default ('jsx') drops spaces between inline elements.
  compressHTML: true,
  // For the CSS minifier: keeps prefixes and max-width queries; firefox121 has :has(), so no :is() wrapping.
  vite: { build: { cssTarget: ['chrome105', 'edge105', 'firefox121', 'safari15.4', 'ios15.4'] } },
});
