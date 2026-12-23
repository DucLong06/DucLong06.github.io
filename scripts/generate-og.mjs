/** Prebuild: renders scripts/og-image.svg to public/og-image.png (1200 × 630). */
import { readFileSync, writeFileSync } from 'fs';

try {
  const { Resvg } = await import('@resvg/resvg-js');
  const png = new Resvg(readFileSync(new URL('./og-image.svg', import.meta.url), 'utf8')).render().asPng();
  writeFileSync(new URL('../public/og-image.png', import.meta.url), png);
  console.log(`[og] Generated public/og-image.png (${Math.round(png.length / 1024)} KB)`);
} catch (err) {
  // Non-fatal: the committed image is used instead
  console.warn('[og] OG image generation failed (non-fatal):', err.message);
}
