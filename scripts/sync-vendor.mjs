/**
 * Re-copies the GSAP plugins and the Jost woff2 subset out of node_modules
 * into vendor/ and assets/fonts/. Run after bumping gsap or @fontsource/jost.
 *   npm run sync:vendor
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const PLUGINS = [
  'gsap', 'ScrollTrigger', 'ScrollSmoother', 'ScrollToPlugin', 'SplitText',
  'DrawSVGPlugin', 'MorphSVGPlugin', 'MotionPathPlugin', 'ScrambleTextPlugin',
  'Flip', 'Observer', 'Draggable', 'InertiaPlugin', 'CustomEase'
];
const WEIGHTS = ['300-normal', '400-normal', '500-normal', '600-normal', '700-normal', '400-italic'];

const root = join(dirname(new URL(import.meta.url).pathname), '..');

await mkdir(join(root, 'vendor/gsap'), { recursive: true });
await mkdir(join(root, 'assets/fonts'), { recursive: true });

for (const p of PLUGINS) {
  await copyFile(
    join(root, `node_modules/gsap/dist/${p}.min.js`),
    join(root, `vendor/gsap/${p}.min.js`)
  );
}
for (const w of WEIGHTS) {
  await copyFile(
    join(root, `node_modules/@fontsource/jost/files/jost-latin-${w}.woff2`),
    join(root, `assets/fonts/jost-latin-${w}.woff2`)
  );
}

console.log(`synced ${PLUGINS.length} GSAP files and ${WEIGHTS.length} font files`);
