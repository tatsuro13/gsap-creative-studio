# APOGEE — Creative Collective

A branding site for **APOGEE**, a fictional creative collective named after the farthest point of an orbit.
Every animation is authored with **GSAP 3.15** — CSS transitions are reserved for a handful of hover underlines.

- Site language: English
- Typeface: **Jost** — a geometric sans in the Futura lineage (Futura is the face on the Apollo 11 lunar plaque, which is where the "farthest point" idea comes from)
- No build step, no CDN, works offline — GSAP and the woff2 files are vendored into `vendor/` and `assets/fonts/`

## Running it

```bash
npm run dev
```

Opens http://localhost:4173. It is a static site, so any server will do.

After bumping GSAP or Jost, re-copy them out of `node_modules`:

```bash
npm run sync:vendor
```

## Layout

```
index.html                     All section markup (project artwork is inline SVG)
assets/css/style.css           Design tokens, typography, layout
assets/js/app.js               The motion system, in numbered chapters
assets/fonts/                  Jost woff2 (300–700 + italic)
vendor/gsap/                   GSAP core + 13 plugins
favicon.svg / favicon.ico      Favicon (circular mark)
apple-touch-icon.png           180×180 for the iOS home screen
og.png                         Open Graph card, 1200×630
site.webmanifest               PWA manifest
assets/brand/                  Source SVGs and the PNGs at each size
scripts/make-brand-assets.mjs  Generates the favicons and the OG card
scripts/sync-vendor.mjs        Re-syncs node_modules → vendor/
```

## Brand assets and Open Graph

```bash
npm run brand
```

Regenerates `favicon.svg`, `favicon.ico` (16/32/48), `apple-touch-icon.png`, `og.png` and `icon-192/512.png` — about 55 KB in total.

Everything is emitted as **SVG made of filled shapes only**. The one rasteriser available on this machine (ImageMagick's built-in SVG renderer) silently drops stroked paths and cannot resolve `@font-face`, so the wordmark is converted to real Jost outlines with opentype.js and the hairlines are drawn as thin rectangles. A useful side effect: the SVGs render identically anywhere, with or without the font installed.

The `<head>` of `index.html` carries canonical, Open Graph (12 tags), a Twitter card (5 tags), four icon declarations, the manifest, `theme-color`, and an Organization JSON-LD block.

> **Required before deploying**: crawlers demand absolute URLs, so replace `https://apogee.studio` in `og:image` and `og:url` with the real origin. There is a comment marking the spot in `<head>`.

## Art direction

Swiss International style crossed with space-programme technical documentation.

| | |
|---|---|
| ink | `#0E0E10` |
| paper | `#EDE7DB` (warm off-white) |
| accent | `#FF3B0F` (vermillion) |
| secondary | `#1F3BFF` |

Oversized geometric type, hairline rules and column grids, index numbering, monospaced technical labels, and a grain overlay. Sections alternate between ink and paper grounds, and the nav colour follows **whichever section is actually underneath it**, measured every frame — that way pins and pin-spacers cannot desync it.

## Everything clickable does something

There are no dead links and nothing that looks pressable but isn't. The label shown by the cursor always matches what actually happens.

| Target | On click |
|---|---|
| The hero `APOGEE` | Genuinely draggable (Draggable + Inertia, springs back on release) |
| Project artwork ×5 | Opens the case-study overlay. The artwork flies out of the card and lands in place (rect deltas computed by hand and tweened). Esc, the backdrop or ✕ sends it back to the card |
| Capability rows ×5 | An accordion opens with duration, lead and deliverables. The shape on the pinned stage morphs to that item at the same time |
| Member portraits ×8 | Flip in 3D to reveal that person's notes (only ever one open at a time) |
| Recognition pills ×9 | ScrambleText swaps in the full citation, then reverts after 3.4 s. The strip itself has inertia dragging |
| Addresses and social handles | Copied to the clipboard with a toast (where the clipboard is blocked, the toast shows the value instead) |
| Email / phone | `mailto:` / `tel:` |
| The giant footer `APOGEE` | Scrolls back to the top |
| Nav / menu / scroll cue / CTAs | Move to the section through ScrollSmoother |

Keyboard support throughout: everything is a real button and reachable with `Tab`, `:focus-visible` draws an accent outline, accordions expose `aria-expanded`, and the overlay is a `role="dialog"` with `aria-modal`, Esc to close and focus restored on exit.

## Scroll set-pieces

**Five pins** and ~76 ScrollTriggers across the page (most of them cheap in-view flags — see Performance notes).

| # | Section | What happens |
|---|---|---|
| 01 | Hero | **Flying through the O.** The hero pins while a vermillion disc filling the counter of the O and the wordmark itself scale up from **the same origin at the same rate**, so the ring of the O stays wrapped around the disc all the way off screen, ending on solid vermillion that hands straight over to the ticker. The counter is not a circle but a **0.476 em × 0.498 em ellipse** (measured off the outline with opentype.js) and the disc takes the same proportions; the baseline is located by temporarily inserting a zero-size inline-block |
| 02 | Ticker | Two rows run in opposite directions, with `timeScale` and skew driven by scroll velocity |
| 03 | Manifesto | The stage pins and the quotation **lights up one word at a time** as you read it (24 words on a staggered scrub) |
| 04 | Work | Pinned horizontal scroll. Cards drift vertically and rotate slightly as they cross, the heading travels against them, and the index top-right updates via ScrambleText |
| 05 | Capabilities | Shapes morph between items with MorphSVG on a pinned stage |
| 06 | Stats | Counters **follow the scroll** rather than firing once |
| 07 | Process | **Four panels deal themselves into a stack.** The outgoing card settles back and dims, and the scroll snaps to each panel |
| 08 | Contact | The huge headline assembles character by character on scrub |
| — | Site-wide | Large faces lean with scroll velocity and settle when it stops. Section numerals roll in with ScrambleText. The **orbit dial** bottom-left drives a satellite on a MotionPath, a drawing arc and a percentage readout off a single trigger |

## Where GSAP is used

| Feature | Used for |
|---|---|
| `CustomEase` | Three brand-specific eases (`apogee` / `curtain` / `snapBack`) that everything else is measured against |
| `gsap.registerEffect` | `riseIn`, so every "rise into place" reveal is identical |
| `ScrollSmoother` | Inertial scrolling plus parallax via `effects()`, applied only to unpinned elements — the two fight over the transform otherwise |
| `SplitText` | Lines/words/chars with `autoSplit` + `mask`, re-splitting automatically on resize and font swap |
| `ScrollTrigger` | ~76 instances / 5 pins. scrub, `snap`, `batch`, `containerAnimation`, `invalidateOnRefresh` |
| `containerAnimation` | Horizontal-position triggers for the cards inside the horizontal gallery |
| `MotionPathPlugin` | Two satellites orbiting in the hero, plus the scroll dial's satellite (that one is a `paused` tween whose `progress()` is driven by hand) |
| `DrawSVGPlugin` | Drawing the orbit rings and looping the scroll cue |
| `MorphSVGPlugin` | Circle ⇄ square ⇄ triangle ⇄ cross ⇄ diamond as the capability changes |
| `ScrambleTextPlugin` | Nav hovers, the restless word "orbit", the cycling status line, and index numerals |
| `Flip` | The Collective's Grid ⇄ Index toggle (interpolating the layout delta). The case-study flight does not use Flip — its source sits inside a pinned, transformed container, so the rects are computed directly |
| `Draggable` + `InertiaPlugin` | The recognition strip and the hero wordmark |
| `Observer` | Pointer parallax in the hero, with mouse and touch normalised |
| `gsap.quickTo` | Custom cursor, magnetic buttons, velocity-driven skew |
| `ScrollToPlugin` | Anchor links routed through ScrollSmoother |
| `gsap.matchMedia` | Desktop-only pins, torn down on resize |
| `getVelocity()` | Drives the ticker's `timeScale`, skew and scaleY |
| `snap` | Panel-to-panel in Process, and integer snapping for the counters and preloader |
| `gsap.ticker` | Piggybacks the Berlin clock onto rAF |

## Accessibility

- `prefers-reduced-motion: reduce` disables ScrollSmoother, the intro, the aperture, the word illumination and the panel stack. The stacked panels revert to normal flow so all four stay readable.
- Decorative SVG, the cursor and the grain are `aria-hidden`.
- `SplitText` preserves the original text in `aria-label`.
- The custom cursor is `pointer: fine` only and off below 560px. To fall back to the OS pointer, `return` at the top of `cursor()` in [assets/js/app.js](assets/js/app.js) — `body.has-cursor` is then never applied, so neither is `cursor: none`.
- The cursor sits at `z-index: 9900`. It has to clear the overlay (9700) and the toast (9600), or the pointer disappears entirely while either is on screen.
- The view toggle uses `role="tab"` / `aria-selected`.

## Performance notes

ScrollSmoother ticks ScrollTrigger every frame whether or not the page actually moved, so two rules apply to anything hanging off `onUpdate`:

- **Only write when the value changed.** An unguarded `quickTo` call in `onUpdate` restarts its tween every frame, rewriting inline styles forever while the page stands still. Before this was guarded the page was issuing roughly 6,000 style writes a second at rest, across ~78 elements including display type in every off-screen section — a whole-document style recalc per frame, which reads as the entire page shimmering.
- **Only write to what is on screen.** The velocity lean keeps a `Set` of the headings currently in view and drives only those; the ticker skips its 48 spans entirely while off screen.

Perpetual tweens are parked by `idleWhenOffscreen()` when their section leaves the viewport — the marquees, the hero's orbit and satellites, the rotating capability shape. A repaint anywhere re-composites the blended grain layer, so animation nobody can see is not free.

**Never scale text by a large factor.** This was the flicker, isolated with the `?off=` switches below: `?off=ap-chars` (letters hold at 1×, everything else unchanged) made it stop. Chrome re-rasterises glyphs at every step of a scale, and the aperture was taking six text layers to 20×. Splitting the wordmark into per-letter layers kept each one inside the texture limit but did not reduce the work — the glyphs were still being redrawn at every scale.

The ring of the O is now a vector ellipse in a viewport-sized SVG (`.hero__portal`), sized from the same font metrics and sitting directly under the disc, so what shows of it is exactly the ring. It grows by animating its **radii**, not by a transform, so its layer never needs to be larger than the viewport. The letters stop at 2.6× and fade — by then every letter but the O has already left the frame, and the vector ring has taken the O's place exactly. Peak glyph rasterisation went from 11,446 device px to 1,474.

**Promote what animates continuously and is large.** `.hero__orbit` is 2234 CSS px of stroked SVG turning on a 220-second loop. Unpromoted, Chrome re-rasterises the whole thing every frame, and the cost lands exactly as the hero settles back at the top after a fast scroll home — measured in Chrome at 2.2 dpr, one or two frames over 25 ms per landing with a worst case of 116 ms. Hinting it with `will-change: transform` removes them: zero frames over 25 ms across six landings, worst 20.5 ms. The hint is applied by the aperture pin's `onToggle` rather than in CSS, so a texture that size is not resident while the hero is off screen.

The inverse is also true and was measured: adding `will-change: opacity` to the text-heavy `.hero__top` / `.hero__bottom`, which do fade across the sequence, made the landing markedly *worse* (seven long frames per six runs against two per four). Promote transformed boxes, not blocks of text.

**Keep composited layers inside the GPU texture limit.** Chrome cannot hold a composited layer beyond roughly 16384 *device* pixels; past that it tiles or drops to software rasterisation, which shows up as the whole top of the page flickering after a fast scroll home. The aperture scales the wordmark, and as one element it reached 16.7× — 18,172 CSS px, which on a 2.2 dpr display is about **40,000 device pixels, 2.4× over the limit**.

The fix is not to cap the scale — capping it breaks the effect, because the ring of the O has to stay wrapped around the disc the whole way out. Instead the scale moves off the wordmark and onto **each letter individually**. Scaling six letters about one shared origin is visually identical to scaling their parent about that origin — nothing shifts relative to anything else — but the layers are a sixth of the size. The wordmark is 1645px wide; one letter is ~270px, so at the disc's full 20× a letter is ~5,200 CSS px / 11,446 device px, comfortably inside the limit, and the ring still travels all the way off screen locked to the disc.

`.hero__title-line` carries `overflow: hidden` to mask the intro reveal, which would crop the letters once they scale on their own, so the intro releases it on completion.

`will-change: transform` is applied to those two elements by the pin's `onToggle` and removed again on the way out. Permanently on, it would pin a texture the size of the largest frame in GPU memory; permanently off, Chrome re-rasterises the glyphs at every step of the climb.

Numeric `scrub` values are also worth questioning under ScrollSmoother — the smoother already eases the scroll position, so a numeric scrub double-smooths it. The aperture uses `scrub: true`.

**Do not blend a fixed layer against the scroller.** `.grain` covers the viewport above everything, and it used to carry `mix-blend-mode: overlay`. A blended element has to read its backdrop — here `#smooth-content`, a composited layer whose transform changes every frame, sitting under five pins that re-layerise as they enter and leave. Chrome flickered the whole top of the page after a fast scroll back to it, because every one of those layer changes forces the blend to be recomputed. Compositing the grain normally removes the backdrop dependency, so it can be cached as a plain static layer. Its `inset` was also `-150%` — a 4660×3200 box, nearly sixteen viewports — where the keyframes only travel ±3%; `inset: -6%` covers them and cuts the area by about 13×.

To put the blend back, add `mix-blend-mode: overlay` to `.grain` (and drop the opacity back to `.055`). Do not pair it with `will-change: transform`: promoting a blended element to its own layer while it still needs the backdrop is what makes Chrome squash and re-promote layers.

`.cursor` is the one fixed blended layer left — `difference`, so it reads on both grounds. It is 44px, so its backdrop region is tiny, but it is the next thing to convert if flicker ever returns; the section-theme hook that drives `.nav.is-paper` and `.dial.is-paper` would give it explicit colours instead.

At rest at the top the page now issues ~530 style writes a second, all of them on the four small SVG elements the hero is actually animating.

## Debugging

`?off=` disables systems one at a time, so a rendering fault can be bisected on the machine that actually reproduces it:

```
http://localhost:4173/?off=grain
http://localhost:4173/?off=cursor,effects
http://localhost:4173/?off=all
```

Names: `grain` `vignette` `blend` `cursor` `smooth` `effects` `aperture` `heroanim` `marquee` `dial`, plus the aperture's own parts: `ap-chars` `ap-disc` `ap-orbit` `ap-fade` `ap-wc`. The active list is logged to the console on load.

## Known constraints

- Where rAF is throttled (an inactive tab, for instance), GSAP's `lagSmoothing` makes playback look slow. This does not affect real use.
- All project imagery is abstract inline SVG — there are no external image assets.
- If the Process snapping feels sticky, delete the `snap:` block from `processStack()` in [assets/js/app.js](assets/js/app.js) to restore free scrolling.
