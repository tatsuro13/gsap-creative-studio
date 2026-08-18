/**
 * Builds the favicon set and the Open Graph card from the brand primitives.
 *   npm run brand
 *
 * Everything is emitted as SVG made of FILLED shapes only — no strokes, no
 * <text>. ImageMagick's built-in SVG renderer (the only rasteriser on this
 * machine) silently drops stroked paths and cannot resolve @font-face, so the
 * wordmark is converted to real Jost outlines with opentype.js and the
 * hairlines are thin rectangles. The SVGs are therefore also portable: they
 * render identically anywhere without the font installed.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { decompress } from 'wawoff2';
import opentype from 'opentype.js';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const out = p => join(root, p);

/* ─── brand ─── */
const INK = '#0E0E10';
const PAPER = '#EDE7DB';
const ACCENT = '#FF3B0F';
const DIM = '#8C877E';      // paper at ~55% over ink, flattened
const SOFT = '#C9C3B8';     // paper at ~80% over ink, flattened
const RULE = '#26262A';     // hairline over ink
const GRID = '#1A1A1D';     // column rules over ink

/* ─── fonts → outlines ─── */
async function loadFont(file) {
  const raw = await decompress(readFileSync(out(`assets/fonts/${file}`)));
  return opentype.parse(new Uint8Array(raw).slice().buffer);
}

/**
 * Serialise a glyph outline ourselves. opentype.js 2.0.0's toPathData emits
 * literal "NaN" for coordinates that round to an integer at the requested
 * precision without being exactly integral (e.g. 176.00000000000003, which
 * accumulated tracking produces routinely) — one silently missing em dash in
 * the footer is how that surfaced.
 */
const num = v => String(Math.round(v * 100) / 100);

function serialize(path) {
  let d = '';
  for (const c of path.commands) {
    switch (c.type) {
      case 'M': d += `M${num(c.x)} ${num(c.y)}`; break;
      case 'L': d += `L${num(c.x)} ${num(c.y)}`; break;
      case 'C': d += `C${num(c.x1)} ${num(c.y1)} ${num(c.x2)} ${num(c.y2)} ${num(c.x)} ${num(c.y)}`; break;
      case 'Q': d += `Q${num(c.x1)} ${num(c.y1)} ${num(c.x)} ${num(c.y)}`; break;
      case 'Z': d += 'Z'; break;
    }
  }
  return d;
}

/**
 * Lay out one line from segments, each of which may use a different font.
 * opentype's own layout is bypassed so tracking can be applied per glyph.
 */
function line(segments, { x, y, anchor = 'start' }) {
  const measured = segments.map(seg => {
    const scale = seg.size / seg.font.unitsPerEm;
    const glyphs = [...seg.text].map(ch => seg.font.charToGlyph(ch));
    const width = glyphs.reduce((w, g) => w + g.advanceWidth * scale + (seg.tracking || 0), 0);
    return { ...seg, glyphs, scale, width };
  });
  const total = measured.reduce((w, s) => w + s.width, 0);

  let cx = anchor === 'end' ? x - total : anchor === 'middle' ? x - total / 2 : x;
  let svg = '';
  for (const seg of measured) {
    for (const g of seg.glyphs) {
      if (g.index === 0) console.warn(`  ! no glyph for ${JSON.stringify(g.unicode)} in this subset`);
      /* One <path> per glyph, never a single concatenated d: ImageMagick's SVG
         renderer resolves winding across subpaths, so an em dash sharing a path
         with the following letters floods into a slab over them. */
      const d = serialize(g.getPath(cx, y, seg.size));
      if (d) svg += `<path d="${d}" fill="${seg.fill}"/>`;
      cx += g.advanceWidth * seg.scale + (seg.tracking || 0);
    }
  }
  return { svg, width: total };
}

/* ─── the mark: a chevron at apogee with its satellite ───
   One filled polygon, so it survives any rasteriser and stays legible at 16px. */
const CHEVRON = 'M13.5 49.5 L32 15 L50.5 49.5 L41.5 49.5 L32 31.5 L22.5 49.5 Z';
const SATELLITE = '<circle cx="32" cy="7.5" r="4.6"/>';

const iconCircle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>APOGEE</title>
  <circle cx="32" cy="32" r="32" fill="${INK}"/>
  <path d="${CHEVRON}" fill="${PAPER}"/>
  ${SATELLITE.replace('<circle', `<circle fill="${ACCENT}"`)}
</svg>
`;

const iconSquare = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>APOGEE</title>
  <rect width="64" height="64" fill="${INK}"/>
  <path d="${CHEVRON}" fill="${PAPER}"/>
  ${SATELLITE.replace('<circle', `<circle fill="${ACCENT}"`)}
</svg>
`;

/* ─── Open Graph card, 1200×630 ─── */
async function buildOg() {
  /* sequential, not Promise.all: wawoff2 is a single WASM instance and
     concurrent decompress calls trample each other's memory */
  const med = await loadFont('jost-latin-500-normal.woff2');
  const book = await loadFont('jost-latin-400-normal.woff2');
  const italic = await loadFont('jost-latin-400-italic.woff2');

  const W = 1200, H = 630, PAD = 72;

  const label = line([{ text: 'CREATIVE COLLECTIVE', font: med, size: 21, tracking: 7.5, fill: DIM }],
    { x: PAD + 30, y: 140 });

  const wordmark = line([{ text: 'APOGEE', font: med, size: 190, tracking: 10, fill: PAPER }],
    { x: PAD, y: 352 });

  const strap = line([
    { text: 'We take brands to their ', font: book, size: 38, fill: SOFT },
    { text: 'farthest', font: italic, size: 38, fill: ACCENT },
    { text: ' point.', font: book, size: 38, fill: SOFT }
  ], { x: PAD, y: 438 });

  const base = line([{ text: 'TOKYO — BERLIN — REMOTE', font: med, size: 20, tracking: 5, fill: DIM }],
    { x: PAD, y: 574 });

  const est = line([{ text: 'EST. 2016', font: med, size: 20, tracking: 5, fill: DIM }],
    { x: W - PAD, y: 574, anchor: 'end' });

  /* 2× intrinsic size, 1× viewBox: renders at 2400×1260 then downsamples clean */
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">
  <rect width="${W}" height="${H}" fill="${INK}"/>

  <!-- column grid -->
  ${[240, 480, 720, 960].map(x => `<rect x="${x}" y="0" width="1" height="${H}" fill="${GRID}"/>`).join('\n  ')}

  <!-- the disc: the O of the wordmark, cropped by the frame -->
  <circle cx="1188" cy="300" r="252" fill="${ACCENT}"/>

  <!-- accent dot before the label -->
  <circle cx="${PAD + 6}" cy="133" r="6" fill="${ACCENT}"/>
  ${label.svg}

  ${wordmark.svg}
  ${strap.svg}

  <rect x="${PAD}" y="520" width="${828}" height="1" fill="${RULE}"/>
  ${base.svg}
  ${est.svg}
</svg>
`;
  return svg;
}

/* ─── emit ─── */
const magick = (args) => execFileSync('magick', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });

mkdirSync(out('assets/brand'), { recursive: true });

writeFileSync(out('favicon.svg'), iconCircle);
writeFileSync(out('assets/brand/icon-square.svg'), iconSquare);
writeFileSync(out('assets/brand/og.svg'), await buildOg());

/* Three flat brand colours plus antialiasing fit a small palette comfortably,
   so quantising is lossless to the eye and roughly a tenth of the bytes. */
const PALETTE = n => ['-strip', '-depth', '8', '-colors', String(n),
                      '-define', 'png:compression-level=9'];

/* favicon PNGs from the circular mark (alpha corners), app icons from the square */
for (const size of [16, 32, 48]) {
  magick(['-background', 'none', 'favicon.svg', '-filter', 'Lanczos',
          '-resize', `${size}x${size}`, ...PALETTE(128), `assets/brand/favicon-${size}.png`]);
}
magick(['assets/brand/favicon-16.png', 'assets/brand/favicon-32.png',
        'assets/brand/favicon-48.png', 'favicon.ico']);

for (const [size, file] of [[180, 'apple-touch-icon.png'],
                            [192, 'assets/brand/icon-192.png'],
                            [512, 'assets/brand/icon-512.png']]) {
  magick(['-background', 'none', 'assets/brand/icon-square.svg', '-filter', 'Lanczos',
          '-resize', `${size}x${size}`, '-background', INK, '-alpha', 'remove',
          '-alpha', 'off', ...PALETTE(64), file]);
}

magick(['assets/brand/og.svg', '-filter', 'Lanczos', '-resize', '1200x630',
        ...PALETTE(250), 'og.png']);

console.log('brand assets written:');
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'og.png',
                 'assets/brand/icon-192.png', 'assets/brand/icon-512.png']) {
  const { size } = (await import('node:fs')).statSync(out(f));
  console.log(`  ${f.padEnd(34)} ${(size / 1024).toFixed(1)} KB`);
}
