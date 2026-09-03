/* ══════════════════════════════════════════════════════════
   APOGEE — motion system
   Every animation on this site is authored with GSAP.
   ══════════════════════════════════════════════════════════ */

gsap.registerPlugin(
  ScrollTrigger, ScrollSmoother, ScrollToPlugin, SplitText,
  DrawSVGPlugin, MorphSVGPlugin, MotionPathPlugin, ScrambleTextPlugin,
  Flip, Observer, Draggable, InertiaPlugin, CustomEase
);

/* ─────────────────────────────────────────────
   00 — SIGNATURE EASES
   The brand's motion voice, written down once.
   ───────────────────────────────────────────── */
CustomEase.create('apogee',   'M0,0 C0.14,0 0.06,1 1,1');            // long, confident settle
CustomEase.create('curtain',  'M0,0 C0.62,0.02 0.2,1 1,1');           // heavy wipe
CustomEase.create('snapBack', 'M0,0 C0.3,1.4 0.5,1 1,1');             // slight overshoot

gsap.defaults({ ease: 'apogee', duration: 1 });

/* Reusable effect so every "rise into place" reveal is identical. */
gsap.registerEffect({
  name: 'riseIn',
  extendTimeline: true,
  defaults: { duration: 1.15, y: 46, stagger: 0.09 },
  effect: (targets, cfg) => gsap.from(targets, {
    y: cfg.y, opacity: 0, duration: cfg.duration,
    stagger: cfg.stagger, ease: 'apogee'
  })
});

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const q = (s, ctx = document) => ctx.querySelector(s);
const qa = (s, ctx = document) => gsap.utils.toArray(s, ctx);

/* ─────────────────────────────────────────────
   DEBUG KILL SWITCHES
   ?off=grain,cursor,…  disables one system at a
   time so a rendering fault can be bisected on
   the machine that actually reproduces it.
   Names: grain vignette blend cursor smooth effects
          aperture heroanim marquee dial dots transmission, plus the
          aperture's own parts: ap-chars ap-disc
          ap-orbit ap-fade ap-wc
   ───────────────────────────────────────────── */
const OFF = new Set(
  (new URLSearchParams(location.search).get('off') || '')
    .split(',').map(x => x.trim()).filter(Boolean)
);
const isOff = name => OFF.has(name) || OFF.has('all');

if (OFF.size) {
  if (isOff('grain')) q('.grain')?.remove();
  if (isOff('vignette')) q('.vignette')?.remove();
  if (isOff('blend')) {
    const st = document.createElement('style');
    st.textContent = '*{mix-blend-mode:normal!important}';
    document.head.appendChild(st);
  }
  console.info('[apogee] disabled:', [...OFF].join(', '));
}

/* ─────────────────────────────────────────────
   01 — SMOOTH SCROLL
   ───────────────────────────────────────────── */
let smoother;
if (!reduced && !isOff('smooth')) {
  smoother = ScrollSmoother.create({
    wrapper: '#smooth-wrapper',
    content: '#smooth-content',
    smooth: 1.15,
    effects: true,
    smoothTouch: 0,
    normalizeScroll: false
  });
}

/* ─────────────────────────────────────────────
   02 — SPLIT TEXT
   autoSplit re-splits on resize / font swap and
   rebuilds the animation via onSplit.
   ───────────────────────────────────────────── */
const heroSplits = [];                             // paused: played by the intro timeline

function buildSplits() {
  qa('[data-split]').forEach(el => {
    const mode = el.dataset.split;                 // lines | words | chars
    const inHero = !!el.closest('.hero');

    SplitText.create(el, {
      type: mode === 'chars' ? 'chars,words,lines' : mode,
      mask: mode === 'words' ? 'lines' : mode,
      autoSplit: true,
      linesClass: 'split-line',
      wordsClass: 'split-word',
      charsClass: 'split-char',
      onSplit(self) {
        /* some splits are driven by a scrubbed timeline elsewhere */
        if (el.hasAttribute('data-split-scrub')) return;
        /* reduced motion: split for nothing — leave the text exactly where it is,
           otherwise a paused from() would render its hidden start state and stay there */
        if (reduced) return;
        const targets = self[mode] || self.lines;
        const anim = gsap.from(targets, {
          yPercent: 118,
          opacity: mode === 'words' ? 0.2 : 1,
          duration: mode === 'chars' ? 0.9 : 1.25,
          stagger: mode === 'chars' ? 0.022 : mode === 'words' ? 0.014 : 0.1,
          ease: 'apogee',
          paused: inHero,
          scrollTrigger: inHero ? undefined : { trigger: el, start: 'top 88%', once: true }
        });
        if (inHero) heroSplits.push(anim);
        return anim;
      }
    });
  });
}

/* ─────────────────────────────────────────────
   03 — PRELOADER → HERO INTRO
   ───────────────────────────────────────────── */
function intro() {
  const loader = q('.loader');
  const counter = { v: 0 };

  const tl = gsap.timeline({
    onStart: () => { if (smoother) smoother.paused(true); },
    onComplete: () => {
      loader.remove();
      /* the line box masked the letters for the reveal; the aperture scales
         each letter individually from here, so the clip has to come off or
         it crops them as they grow */
      q('.hero__title-line')?.classList.add('is-unmasked');
      if (smoother) smoother.paused(false);
      ScrollTrigger.refresh();
    }
  });

  /* word cycle — STRATEGY / IDENTITY / MOTION / APOGEE */
  qa('.loader__word span').forEach((word, i) => {
    tl.to(word, { yPercent: 0, duration: 0.7, ease: 'apogee' }, i * 0.34)
      .to(word, { yPercent: -110, duration: 0.6, ease: 'apogee' },
          i * 0.34 + (i === 3 ? 1.15 : 0.62));
  });

  /* counter 000 → 100, snapped, with the bar tracking it */
  tl.to(counter, {
    v: 100, duration: 2.1, ease: 'power1.inOut', snap: { v: 1 },
    onUpdate: () => q('.loader__num').textContent = String(Math.round(counter.v)).padStart(3, '0')
  }, 0)
    .to('.loader__bar i', { scaleX: 1, duration: 2.1, ease: 'power1.inOut' }, 0)
    .to('.loader__meta, .loader__bottom', { opacity: 0, duration: 0.4 }, 2.0)

    /* vermillion curtain wipes the loader away */
    .to('.loader__curtain', { yPercent: -100, duration: 1.1, ease: 'curtain' }, 2.15)
    .to('.loader', { yPercent: -100, duration: 1.1, ease: 'curtain' }, 2.55)

    /* ── hero ── */
    .from('[data-hero-char]', {
      yPercent: 115, duration: 1.5, stagger: 0.055, ease: 'apogee'
    }, 2.75)
    .from('.hero__rules i', { scaleY: 0, transformOrigin: '50% 0%', duration: 1.4, stagger: 0.06 }, 2.8)
    .from('.hero__orbit', { scale: 1.35, opacity: 0, duration: 2.2, ease: 'apogee' }, 2.7)
    .fromTo('.orbit-ring, .orbit-ellipse',
      { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 2.4, stagger: 0.14, ease: 'apogee' }, 2.8)
    .add(() => heroSplits.forEach((a, i) => a.delay(i * 0.12).restart(true)), 3.05)
    .from('.hero__meta-row', { opacity: 0, x: -14, duration: 0.9, stagger: 0.1 }, 3.3)
    .from('.hero__scroll', { opacity: 0, y: -16, duration: 0.9 }, 3.5)
    .from('.nav__mark, .nav__links a, .nav__right > *, .nav__burger', {
      opacity: 0, y: -14, duration: 0.8, stagger: 0.06
    }, 3.15)
    .fromTo('.nav__progress', { scaleX: 0 }, { scaleX: 1, duration: 1, transformOrigin: '0 50%' }, 3.15);

  return tl;
}


/* Perpetual tweens keep repainting even when nobody can see them, and every
   repaint re-composites the full-viewport blended grain layer on top. Park
   them whenever their section leaves the viewport. onRefresh sets the state
   at creation too — onToggle alone never fires for a section that starts
   off screen, which is most of them. */
function idleWhenOffscreen(trigger, tweens) {
  const list = [].concat(tweens).filter(Boolean);
  if (!list.length) return;
  const set = active => list.forEach(t => (active ? t.play() : t.pause()));
  ScrollTrigger.create({
    trigger, start: 'top bottom', end: 'bottom top',
    onToggle: self => set(self.isActive),
    onRefresh: self => set(self.isActive)
  });
}

/* ─────────────────────────────────────────────
   04 — HERO: perpetual orbit + pointer parallax
   ───────────────────────────────────────────── */
function hero() {
  if (reduced) return;                             // no perpetual motion, no scrub

  /* satellite riding the dashed orbit path */
  const sat = gsap.to('.orbit-sat', {
    motionPath: { path: '#orbitPath', align: '#orbitPath', alignOrigin: [0.5, 0.5], start: 0, end: 1 },
    duration: 26, repeat: -1, ease: 'none'
  });
  const sat2 = gsap.to('.orbit-sat-2', {
    motionPath: { path: '#orbitPath', align: '#orbitPath', alignOrigin: [0.5, 0.5], start: 0.5, end: -0.5 },
    duration: 44, repeat: -1, ease: 'none'
  });
  gsap.to('.nav__glyph-sat', {                       // in the fixed nav — always visible
    rotation: 360, transformOrigin: '20px 20px', duration: 9, repeat: -1, ease: 'none'
  });
  const spin = gsap.to('.hero__orbit', { rotation: 360, duration: 220, repeat: -1, ease: 'none' });

  /* scroll cue line drawing on a loop */
  const cue = gsap.fromTo('.scroll-line', { drawSVG: '0% 0%' },
    { drawSVG: '0% 100%', duration: 1.4, repeat: -1, repeatDelay: 0.5, ease: 'power2.inOut' });

  idleWhenOffscreen('.hero', [sat, sat2, spin, cue]);
  if (isOff('heroanim')) [sat, sat2, spin, cue].forEach(t => t.pause(0));

  aperture();

  /* Observer normalises mouse + touch into one pointer parallax */
  if (!reduced && window.matchMedia('(pointer:fine)').matches) {
    /* x/y on .hero__title-line belongs to Draggable now — the parallax
       only touches the orbit so the two never fight over a transform */
    const orbitX = gsap.quickTo('.hero__orbit', 'xPercent', { duration: 1.4, ease: 'power3' });
    const orbitY = gsap.quickTo('.hero__orbit', 'yPercent', { duration: 1.4, ease: 'power3' });

    Observer.create({
      target: '.hero',
      type: 'pointer',
      onMove: self => {
        const nx = gsap.utils.mapRange(0, window.innerWidth, -1, 1, self.x);
        const ny = gsap.utils.mapRange(0, window.innerHeight, -1, 1, self.y);
        orbitX(nx * 3.2); orbitY(ny * 3.2);
      }
    });
  }
}


/* ─────────────────────────────────────────────
   04b — APERTURE
   The hero pins and the page flies through the
   counter of the O: a vermillion disc sized to
   that counter and the wordmark share an origin
   and a scale, so the letter stays wrapped
   around the disc all the way off screen.
   ───────────────────────────────────────────── */
function aperture() {
  if (isOff('aperture')) return;
  const hero = q('.hero');
  const title = q('.hero__title');
  const line = q('.hero__title-line');
  const disc = q('[data-aperture]');
  const oChar = q('[data-hero-o]');
  const chars = qa('[data-hero-char]');
  const portal = q('[data-portal]');
  const ring = q('[data-portal-ring]');
  const geo = { scale: 30, ringRx: 1, ringRy: 1, charCap: 2.6 };

  /* Exact geometry of Jost 500 "O", read off the font outline with
     opentype.js (same toolchain as scripts/make-brand-assets.mjs):
     the counter is an ellipse 0.476 × 0.498 em — 4.6% taller than it is
     wide — centred 0.401 em right of the pen origin and 0.350 em above the
     baseline. The disc takes those exact proportions rather than being a
     circle inscribed in them, or it leaves a sliver of ink top and bottom.
     `over` then pushes it 6% past the counter: the disc is painted beneath
     the wordmark, so the excess disappears under the O's stroke (which is
     0.125 em thick), while sizing it dead-on leaves the two antialiased
     edges meeting with a visible hairline of ground between them.
     Measuring the span's border box instead would be wrong twice over: the
     box is the line box, not the glyph, and letter-spacing shifts its
     centre off the ink. */
  const O = { cx: 0.401, cy: 0.350, w: 0.476, h: 0.498, over: 1.06, outer: 0.727, outerH: 0.728 };

  /* measured on every refresh — the O moves with every breakpoint */
  const place = () => {
    /* geometry has to be read with the wordmark at rest, or a refresh part
       way through the pinned scrub would measure the scaled-up letter */
    const scaleWas = gsap.getProperty(chars[0], 'scaleX') || 1;
    gsap.set(chars, { scaleX: 1, scaleY: 1 });

    const h = hero.getBoundingClientRect();
    const box = oChar.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(oChar).fontSize);

    /* A zero-size inline-block sits its bottom edge exactly on the text
       baseline. That is the one way to locate the baseline in the DOM
       without trusting canvas metrics to agree with the layout engine. */
    const probe = document.createElement('i');
    probe.style.cssText = 'display:inline-block;width:0;height:0;overflow:hidden';
    oChar.appendChild(probe);
    const baseline = probe.getBoundingClientRect().top;
    probe.remove();

    /* discount any Draggable offset the wordmark is carrying */
    const lx = gsap.getProperty(line, 'x') || 0;
    const ly = gsap.getProperty(line, 'y') || 0;

    const cx = box.left - h.left - lx + O.cx * fs;
    const cy = baseline - h.top - ly - O.cy * fs;
    const dw = O.w * O.over * fs;
    const dh = O.h * O.over * fs;

    /* geometry only — scale and opacity belong to the scrubbed timeline, or a
       refresh mid-sequence would snap the disc back to its resting size */
    gsap.set(disc, { width: dw, height: dh, x: cx - dw / 2, y: cy - dh / 2 });

    /* Each letter scales about the counter of the O, expressed in its own
       coordinate space. Scaling the six letters individually is visually
       identical to scaling their parent — they share one origin, so nothing
       shifts relative to anything else — but it keeps every composited layer
       small. The whole wordmark is 1645px wide; one letter is ~270px, so at
       the disc's full 16.7× a letter is ~4,500px where the wordmark would be
       18,000px, and Chrome never has to tile a layer past its texture limit. */
    chars.forEach(c => {
      const r = c.getBoundingClientRect();
      gsap.set(c, {
        transformOrigin: `${cx - (r.left - h.left - lx)}px ${cy - (r.top - h.top - ly)}px`
      });
    });

    /* The ring of the O as vector, a hair inside the glyph's outer ink so it
       can never peek out from behind the real letter while both are up. */
    portal.setAttribute('viewBox', `0 0 ${h.width} ${h.height}`);
    geo.ringRx = (O.outer * fs / 2) * 0.985;
    geo.ringRy = (O.outerH * fs / 2) * 0.985;
    ring.setAttribute('cx', cx);
    ring.setAttribute('cy', cy);
    ring.setAttribute('rx', geo.ringRx);
    ring.setAttribute('ry', geo.ringRy);

    const far = Math.max(
      Math.hypot(cx, cy), Math.hypot(h.width - cx, cy),
      Math.hypot(cx, h.height - cy), Math.hypot(h.width - cx, h.height - cy));
    /* the narrow axis decides coverage — both must clear the far corner */
    geo.scale = (far * 2.6) / Math.min(dw, dh);

    gsap.set(chars, { scaleX: scaleWas, scaleY: scaleWas });
    return geo.scale;
  };
  place();

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: '+=160%',
      pin: true,
      /* scrub:true, not a number. ScrollSmoother already eases the scroll
         position, so a numeric scrub double-smooths; jumping to the top from
         the bottom then left the wordmark stranded at 16× for ~67 frames
         while the lag caught up. Tracking the position exactly means at most
         one such frame. */
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onRefresh: place,
      /* Promote only while the sequence is live. Left on permanently this
         would pin a texture the size of the largest frame in GPU memory;
         left off entirely Chrome re-rasterises the glyphs at every step of
         the climb. Scope it to the pin and both problems go away. */
      onToggle: self => {
        line.classList.add('is-unmasked');
        /* Measured: promoting the text-heavy .hero__top/.hero__bottom with
           will-change:opacity made the settle markedly worse (7 long frames
           per 6 runs against 2 per 4). Only the transformed elements get a
           hint. */
        /* The orbit is 2234px of stroked SVG turning continuously; unpromoted,
           Chrome re-rasterises all of it every frame and the cost lands just
           as the hero settles back at the top. Measured over six runs: long
           frames (>25ms) went from one or two per landing, worst 116ms, to
           none at all, worst 20ms. Scoped to the pin so the texture is not
           resident for the whole page. */
        if (isOff('ap-wc')) return;
        gsap.set([...chars, disc, q('.hero__orbit')],
          { willChange: self.isActive ? 'transform' : 'auto' });
      }
    }
  });

  /* ?off=ap-chars / ap-disc / ap-orbit / ap-fade / ap-wc bisect the pieces */
  tl.to('.hero__top, .hero__bottom, .hero__rules',
      { opacity: isOff('ap-fade') ? 1 : 0, ease: 'none', duration: 0.22 }, 0)
    .to('.hero__orbit', isOff('ap-orbit')
      ? { opacity: 1, duration: 0.75 }
      : { scale: 2.6, opacity: 0, ease: 'power1.in', duration: 0.75 }, 0)
    /* Disc and wordmark climb together: both start at scale 1 — the disc is
       already sized to the counter — and share one curve, so the ring of the O
       stays locked around the disc the whole way out. Starting the disc at 0
       instead would make it lag the letter badly through the early frames. */
    .fromTo(disc, { scale: 1, opacity: 0 },
      { opacity: isOff('ap-disc') ? 0 : 1, ease: 'none', duration: 0.06 }, 0.10)
    .fromTo(disc, { scale: 1 },
      { scale: () => (isOff('ap-disc') ? 1 : geo.scale), ease: 'power2.in', duration: 0.82,
        onUpdate() {
          /* the ring tracks the disc exactly, by radius rather than scale */
          const k = gsap.getProperty(disc, 'scale') || 1;
          ring.setAttribute('rx', (geo.ringRx * k).toFixed(2));
          ring.setAttribute('ry', (geo.ringRy * k).toFixed(2));
        } }, 0.10)
    /* The letters only run to charCap. By then every letter but the O has
       already left the frame, and the vector ring below has taken the O's
       place exactly, so capping them here is invisible — and it keeps Chrome
       from re-rasterising six glyph layers at every step of a 20× climb,
       which is what produced the flicker. */
    .fromTo(chars, { scaleX: 1, scaleY: 1 }, {
      scaleX: () => (isOff('ap-chars') ? 1 : geo.scale),
      scaleY: () => (isOff('ap-chars') ? 1 : geo.scale),
      ease: 'power2.in', duration: 0.82,
      modifiers: {
        scaleX: v => Math.min(parseFloat(v), geo.charCap),
        scaleY: v => Math.min(parseFloat(v), geo.charCap)
      }
    }, 0.10)
    /* the ring appears behind the still-opaque letters, then they go */
    .to(ring, { opacity: 1, ease: 'none', duration: 0.01 }, 0.11)
    .to(title, { opacity: 0, ease: 'none', duration: 0.06 }, 0.30)

    ;
}

/* ─────────────────────────────────────────────
   05 — CUSTOM CURSOR
   ───────────────────────────────────────────── */
function cursor() {
  if (reduced || isOff('cursor') || !window.matchMedia('(pointer:fine)').matches) return;
  const el = q('.cursor');
  const ring = q('.cursor__ring');
  const label = q('.cursor__label span');
  document.body.classList.add('has-cursor');

  const xTo = gsap.quickTo(el, 'x', { duration: 0.36, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.36, ease: 'power3' });

  /* quickTo can only reset individual properties, never the `scale` shorthand */
  const sxTo = gsap.quickTo(ring, 'scaleX', { duration: 0.5, ease: 'apogee' });
  const syTo = gsap.quickTo(ring, 'scaleY', { duration: 0.5, ease: 'apogee' });
  const rs = v => { sxTo(v); syTo(v); };

  const dot = q('.cursor__dot');
  let hovered = null;

  /* The hover state is derived from whatever is under the pointer rather than
     from per-element enter/leave pairs. Self-correcting: when a hovered
     element is hidden or removed mid-interaction (closing the case overlay
     from its own CTA, for instance) no `mouseleave` ever fires and the
     pointer would stay stuck in its hover form. */
  const setHover = target => {
    if (target === hovered) return;
    hovered = target;

    if (target) {
      rs(1.75);
      el.classList.add('is-hover');
      /* grow the dot rather than hiding it — a 1.5px ring on its own is too
         easy to lose, which reads as the pointer having disappeared */
      gsap.to(dot, { scaleX: 1.6, scaleY: 1.6, duration: 0.4, ease: 'apogee', overwrite: true });
      label.textContent = target.dataset.cursor;
      gsap.fromTo(label, { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: 'apogee' });
    } else {
      rs(1);
      el.classList.remove('is-hover');
      gsap.to(dot, { scaleX: 1, scaleY: 1, duration: 0.4, ease: 'apogee', overwrite: true });
      gsap.to(label, { yPercent: -110, duration: 0.35, ease: 'apogee' });
    }
  };

  gsap.set(el, { xPercent: 0, yPercent: 0 });
  window.addEventListener('mousemove', e => {
    xTo(e.clientX); yTo(e.clientY);
    gsap.to(el, { opacity: 1, duration: 0.3, overwrite: 'auto' });
    setHover(e.target?.closest?.('[data-cursor]') || null);
  }, { passive: true });

  window.addEventListener('mouseleave', () => gsap.to(el, { opacity: 0, duration: 0.3 }));
  window.addEventListener('mouseenter', () => gsap.to(el, { opacity: 1, duration: 0.3 }));
}

/* ─────────────────────────────────────────────
   06 — NAV: clock, theme inversion, progress,
        scramble hovers, magnetic buttons, menu
   ───────────────────────────────────────────── */
function navigation() {
  const nav = q('[data-nav]');

  /* live Berlin clock — real local time at the studio, a small technical honesty */
  const clock = q('[data-clock]');
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Europe/Berlin', hour12: false });
    clock.textContent = `${t} BERLIN`;
  };
  tick();
  gsap.ticker.add(() => { if (gsap.ticker.frame % 30 === 0) tick(); });

  /* Read progress + nav colour inversion.
     The theme is read from whichever section is actually under the nav,
     so pinned sections and pin-spacers can't desync it. */
  const bar = q('[data-progress]');
  const themed = qa('[data-theme]');
  const dialEl = q('[data-dial]');
  const LINE = 48;

  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      gsap.set(bar, { scaleX: self.progress });
      for (let i = 0; i < themed.length; i++) {
        const r = themed[i].getBoundingClientRect();
        if (r.top <= LINE && r.bottom > LINE) {
          const paper = themed[i].dataset.theme === 'paper';
          nav.classList.toggle('is-paper', paper);
          dialEl?.classList.toggle('is-paper', paper);
          break;
        }
      }
    }
  });

  /* ScrambleText on link hover */
  qa('[data-scramble]').forEach(link => {
    const original = link.textContent;
    link.addEventListener('mouseenter', () => gsap.to(link, {
      duration: 0.55, ease: 'none',
      scrambleText: { text: original, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', speed: 0.7, revealDelay: 0.1 }
    }));
  });

  /* magnetic buttons */
  qa('[data-magnetic]').forEach(btn => {
    const mx = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
    const my = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      mx((e.clientX - (r.left + r.width / 2)) * 0.3);
      my((e.clientY - (r.top + r.height / 2)) * 0.45);
    });
    btn.addEventListener('mouseleave', () => { mx(0); my(0); });
  });

  /* anchor links routed through ScrollSmoother (the case CTA handles itself) */
  qa('a[href^="#"]:not([data-case-cta])').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = q(id);
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (smoother) smoother.scrollTo(target, true, 'top 0px');
    else gsap.to(window, { scrollTo: { y: target, autoKill: false }, duration: 1.2 });
  }));

  /* mobile menu */
  const menu = q('[data-menu]');
  const burger = q('[data-burger]');
  const items = qa('.menu__list a');
  let open = false;

  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { clipPath: 'inset(0 0 100% 0)' })
    .to(menu, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'curtain' })
    .from(items, { yPercent: 110, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'apogee' }, 0.15)
    .from('.menu__foot', { opacity: 0, duration: 0.5 }, 0.5)
    .to(burger.children[0], { rotate: 45, y: 3.5, duration: 0.4 }, 0)
    .to(burger.children[1], { rotate: -45, y: -3.5, duration: 0.4 }, 0);

  function closeMenu() {
    if (!open) return;
    open = false;
    menu.classList.remove('is-open');
    menuTl.reverse();
    if (smoother) smoother.paused(false);
  }
  burger.addEventListener('click', () => {
    open = !open;
    menu.classList.toggle('is-open', open);
    open ? menuTl.play() : menuTl.reverse();
    if (smoother) smoother.paused(open);
  });
}

/* ─────────────────────────────────────────────
   07 — TICKER: infinite loop + scroll-velocity
        timeScale and skew
   ───────────────────────────────────────────── */
function ticker() {
  const track = q('[data-marquee]');
  const rev = q('[data-marquee-rev]');
  const loop = gsap.to(track, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
  const loopRev = gsap.fromTo(rev, { xPercent: -50 }, { xPercent: 0, duration: 34, ease: 'none', repeat: -1 });

  const skewTo = gsap.quickTo('.ticker__set span', 'skewX', { duration: 0.7, ease: 'power3' });
  const scaleTo = gsap.quickTo('.ticker__set span', 'scaleY', { duration: 0.7, ease: 'power3' });

  /* ScrollSmoother ticks ScrollTrigger every frame whether or not the page
     actually moved, so an unguarded onUpdate restarts these quickTo tweens
     forever and rewrites inline styles on 48 spans at 60fps while the page
     is standing still. Only write when the value has really changed. */
  let lastSkew = 0, lastScale = 1, lastTime = 1, visible = false;

  ScrollTrigger.create({
    trigger: '.ticker', start: 'top bottom', end: 'bottom top',
    onToggle: self => (visible = self.isActive),
    onRefresh: self => (visible = self.isActive)
  });

  ScrollTrigger.create({
    onUpdate: self => {
      const v = self.getVelocity();
      const t = gsap.utils.clamp(0.4, 5, 1 + Math.abs(v) / 900);
      if (Math.abs(t - lastTime) > 0.01) { loop.timeScale(t); loopRev.timeScale(t); lastTime = t; }
      if (!visible) return;                      // 48 spans nobody can see

      const skew = gsap.utils.clamp(-9, 9, v / -190);
      const scale = gsap.utils.clamp(1, 1.14, 1 + Math.abs(v) / 12000);
      if (Math.abs(skew - lastSkew) > 0.01) { skewTo(skew); lastSkew = skew; }
      if (Math.abs(scale - lastScale) > 0.001) { scaleTo(scale); lastScale = scale; }
    }
  });
  /* settle back when scrolling stops */
  ScrollTrigger.addEventListener('scrollEnd', () => {
    gsap.to([loop, loopRev], { timeScale: 1, duration: 1.2 });
    lastTime = 1;
    if (lastSkew) { skewTo(0); lastSkew = 0; }
    if (lastScale !== 1) { scaleTo(1); lastScale = 1; }
  });

  idleWhenOffscreen('.ticker', [loop, loopRev]);
  if (isOff('marquee')) { loop.pause(0); loopRev.pause(0); }
}

/* ─────────────────────────────────────────────
   08 — MANIFESTO
   ───────────────────────────────────────────── */
function manifesto() {
  /* ── the quote lights up one word at a time while the stage is pinned ── */
  if (!reduced) {
    const stage = q('[data-manifesto-stage]');
    const words = qa('.manifesto__quote .split-word');

    gsap.set(words, { opacity: 0.13 });
    gsap.to(words, {
      opacity: 1,
      ease: 'none',
      stagger: { each: 1, from: 'start' },
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: '+=130%',
        pin: true,
        scrub: 0.55,
        anticipatePin: 1,
        invalidateOnRefresh: true
      }
    });
  }

  /* the word "orbit" never settles */
  const orbit = q('[data-scramble-loop]');
  gsap.to(orbit, {
    duration: 1.3, ease: 'none', repeat: -1, repeatDelay: 3.4,
    scrambleText: { text: 'orbit', chars: 'oöbrit0123', speed: 0.45, revealDelay: 0.5 },
    scrollTrigger: { trigger: orbit, start: 'top 90%', end: 'bottom top', toggleActions: 'play pause resume pause' }
  });

  /* the three tenets rise one column at a time */
  qa('[data-tenet]').forEach(t => {
    gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 88%', once: true } })
      .riseIn(t.children, { y: 34, stagger: 0.08 });
  });
}

/* ─────────────────────────────────────────────
   09 — WORK: pinned horizontal gallery with
        containerAnimation-driven child reveals
   ───────────────────────────────────────────── */
function work() {
  const section = q('.work');
  const track = q('[data-work-track]');
  const distance = () => track.scrollWidth - window.innerWidth;

  const scrollTween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => '+=' + distance(),
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true
    }
  });

  /* the head slides against the travel — cheap depth, all scrub */
  gsap.to('.work__head', {
    x: () => -distance() * 0.06, ease: 'none',
    scrollTrigger: {
      trigger: section, start: 'top top', end: () => '+=' + distance(),
      scrub: 0.6, invalidateOnRefresh: true
    }
  });

  const indexEl = q('[data-work-index]');
  const setIndex = n => {
    const t = String(n).padStart(2, '0');
    if (indexEl.textContent === t) return;
    gsap.to(indexEl, {
      duration: 0.4, ease: 'none',
      scrambleText: { text: t, chars: '0123456789', speed: 1 }
    });
  };

  qa('.proj', track).forEach((proj, i) => {
    const art = q('.proj__art', proj);
    const info = q('.proj__info', proj);
    const common = { trigger: proj, containerAnimation: scrollTween };

    /* which card owns the frame right now */
    ScrollTrigger.create({
      ...common, start: 'left 62%', end: 'right 38%',
      onToggle: self => { if (self.isActive) setIndex(i + 1); }
    });

    /* a slow drift through the frame: rise, level, fall */
    gsap.fromTo(proj, { y: 28, rotate: 1.1 }, {
      y: -28, rotate: -1.1, ease: 'none',
      scrollTrigger: { ...common, start: 'left right', end: 'right left', scrub: true }
    });

    /* inner parallax inside each frame — scale gives the shift its margin */
    gsap.set(art, { scale: 1.1 });
    gsap.fromTo(art, { xPercent: -4 }, {
      xPercent: 4, ease: 'none',
      scrollTrigger: { ...common, start: 'left right', end: 'right left', scrub: true }
    });

    /* frame reveal */
    gsap.from(q('.proj__visual', proj), {
      clipPath: 'inset(0% 0% 100% 0%)', duration: 1.3, ease: 'apogee',
      scrollTrigger: { ...common, start: 'left 92%', once: true }
    });
    gsap.from(info.children, {
      yPercent: 60, opacity: 0, duration: 1, stagger: 0.07, ease: 'apogee',
      scrollTrigger: { ...common, start: 'left 82%', once: true }
    });

    /* the artwork's own elements stagger in
       (scaleX/scaleY, not scale — ScrollTrigger can only reset individual props) */
    gsap.from(qa('.pa', art), {
      opacity: 0, scaleX: 0.92, scaleY: 0.92, transformOrigin: '50% 50%',
      duration: 1, stagger: 0.06,
      scrollTrigger: { ...common, start: 'left 88%', once: true }
    });

    /* hover: lift + desaturate neighbours */
    proj.addEventListener('mouseenter', () => gsap.to(art, { scale: 1.17, duration: 0.9 }));
    proj.addEventListener('mouseleave', () => gsap.to(art, { scale: 1.1, duration: 0.9 }));
  });

  gsap.from(qa('.work__end > *'), {
    yPercent: 80, opacity: 0, duration: 1.1, stagger: 0.1, ease: 'apogee',
    scrollTrigger: { trigger: '.work__end', containerAnimation: scrollTween, start: 'left 90%', once: true }
  });
}

/* ─────────────────────────────────────────────
   10 — CAPABILITY SIGNAL
   A procedural 5.2-second dot loop: the texture
   of a short halftone film, without a video file.
   ───────────────────────────────────────────── */
function capabilitySignal() {
  const canvas = q('[data-dot-field]');
  const host = canvas?.closest('.caps__signal');
  if (!canvas || !host || isOff('dots')) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  let width = 0, height = 0, dpr = 1;
  let active = false, raf = 0, lastFrame = -Infinity;
  let shownMode = Number(host.dataset.dotMode) || 0;

  const resize = () => {
    const r = host.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width));
    height = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nextW = Math.round(width * dpr);
    const nextH = Math.round(height * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  const draw = ms => {
    if (!width || !height) resize();
    const targetMode = Number(host.dataset.dotMode) || 0;
    shownMode += (targetMode - shownMode) * 0.055;

    /* modulo time makes the field return to the exact same frame */
    const t = ((ms % 5200) / 5200) * Math.PI * 2;
    const spacing = gsap.utils.clamp(10, 17, width / 34);
    const cols = Math.ceil(width / spacing) + 1;
    const rows = Math.ceil(height / spacing) + 1;
    const focusX = Math.cos(t * 0.82 + shownMode * 0.91) * 0.34;
    const focusY = Math.sin(t * 1.07 + shownMode * 0.63) * 0.26;

    ctx.fillStyle = '#090c0a';
    ctx.fillRect(0, 0, width, height);
    ctx.beginPath();
    const hot = new Path2D();

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * spacing + spacing * 0.5;
        const y = row * spacing + spacing * 0.5;
        const nx = (x / width - 0.5) * 2;
        const ny = (y / height - 0.5) * 2;
        const distance = Math.hypot(nx * 0.8, ny);
        const ripple = 0.5 + 0.5 * Math.sin(distance * (15 + shownMode * 0.45) - t * 3.1);
        const sweep = 0.5 + 0.5 * Math.sin((nx * Math.cos(t) + ny * Math.sin(t)) * 9 - t * 2.2);
        const lens = Math.exp(-Math.hypot(nx - focusX, ny - focusY) * 5.2);
        const edge = Math.max(0, 1 - distance * 0.44);
        const energy = gsap.utils.clamp(0, 1, (ripple * 0.38 + sweep * 0.25 + lens * 0.72) * edge);
        const radius = spacing * (0.055 + energy * 0.235);
        const path = lens > 0.68 && ripple > 0.54 ? hot : ctx;
        path.moveTo(x + radius, y);
        path.arc(x, y, radius, 0, Math.PI * 2);
      }
    }

    ctx.fillStyle = 'rgba(237,231,219,.72)';
    ctx.fill();
    ctx.fillStyle = 'rgba(143,219,255,.94)';
    ctx.fill(hot);
  };

  const loop = ms => {
    if (!active) { raf = 0; return; }
    if (ms - lastFrame >= 32) {
      draw(ms);
      lastFrame = ms;
    }
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (!active || raf || document.hidden) return;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  resize();
  draw(reduced ? 1800 : performance.now());

  new ResizeObserver(() => {
    resize();
    if (reduced || !active) draw(reduced ? 1800 : performance.now());
  }).observe(host);

  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting && !reduced;
    active ? start() : stop();
  }, { rootMargin: '25% 0px' }).observe(host);

  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
}

/* ─────────────────────────────────────────────
   10b — CAPABILITIES: pinned index + MorphSVG
   ───────────────────────────────────────────── */
function capabilities() {
  const SHAPES = {
    circle:  'M150,20 A130,130 0 1,1 149,20 Z',
    square:  'M20,20 H280 V280 H20 Z',
    tri:     'M150,20 L280,265 H20 Z',
    cross:   'M115,20 H185 V115 H280 V185 H185 V280 H115 V185 H20 V115 H115 Z',
    diamond: 'M150,10 L290,150 L150,290 L10,150 Z'
  };
  const FILLS = {
    circle:  'M150,60 A90,90 0 1,1 149,60 Z',
    square:  'M65,65 H235 V235 H65 Z',
    tri:     'M150,70 L245,235 H55 Z',
    cross:   'M130,55 H170 V130 H245 V170 H170 V245 H130 V170 H55 V130 H130 Z',
    diamond: 'M150,55 L245,150 L150,245 L55,150 Z'
  };

  const outline = q('[data-morph-target]');
  const fill = q('[data-morph-fill]');
  const bignum = q('[data-cap-num]');
  const caps = qa('[data-cap]');
  const signal = q('.caps__signal');
  const signalReadout = q('[data-dot-readout]');

  idleWhenOffscreen('.caps',
    gsap.to('.caps__shape', { rotation: 360, duration: 90, repeat: -1, ease: 'none', transformOrigin: '50% 50%' }));

  caps.forEach((cap, i) => {
    const shape = cap.dataset.shape;

    /* drive the pinned stage — called by scroll position and by clicks */
    const activate = () => {
      if (cap.classList.contains('is-active')) return;
      caps.forEach(c => c.classList.remove('is-active'));
      cap.classList.add('is-active');
      if (signal) signal.dataset.dotMode = String(i);
      if (signalReadout) signalReadout.textContent = `${String(i + 1).padStart(2, '0')} / ${String(caps.length).padStart(2, '0')}`;

      gsap.to(outline, { duration: 1, morphSVG: SHAPES[shape], ease: 'apogee' });
      gsap.to(fill, { duration: 1.1, morphSVG: FILLS[shape], ease: 'apogee' });
      gsap.fromTo(fill, { rotation: 0 }, { rotation: 90, duration: 1.4, transformOrigin: '50% 50%', ease: 'apogee' });
      gsap.to(bignum, {
        duration: 0.55, ease: 'none',
        scrambleText: { text: String(i + 1).padStart(2, '0'), chars: '0123456789', speed: 0.9 }
      });
    };

    ScrollTrigger.create({
      trigger: cap,
      start: 'top 58%',
      end: 'bottom 58%',
      onToggle: self => { if (self.isActive) activate(); }
    });

    /* each row lifts as it enters */
    gsap.from(cap, {
      yPercent: 14, opacity: 0, duration: 1.1, ease: 'apogee',
      scrollTrigger: { trigger: cap, start: 'top 92%', once: true }
    });
    /* body text fades up with the row */
    gsap.to(q('.cap__body', cap), {
      opacity: 1, y: 0, duration: 1,
      scrollTrigger: { trigger: cap, start: 'top 78%', once: true }
    });

    /* ── click to expand the detail panel ──
       Height is animated, so the pin's end position moves: refresh once settled. */
    const toggle = q('[data-cap-toggle]', cap);
    const more = q('[data-cap-more]', cap);
    let open = false;

    toggle.addEventListener('click', () => {
      open = !open;
      cap.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));

      gsap.to(more, {
        height: open ? 'auto' : 0,
        duration: 0.7,
        ease: 'apogee',
        onComplete: () => ScrollTrigger.refresh()
      });
      gsap.fromTo(q('.cap__more-in', cap).children,
        { y: open ? 26 : 0, opacity: open ? 0 : 1 },
        { y: 0, opacity: open ? 1 : 0, duration: 0.7, stagger: 0.06, ease: 'apogee' });

      /* rotate the plus into a minus */
      gsap.to(q('.cap__plus i:last-child', cap), {
        scaleY: open ? 0 : 1, duration: 0.45, ease: 'apogee'
      });

      /* opening a row also makes it the active one on the stage */
      if (open) activate();
    });
  });

  /* pin the stage beside the list — desktop only, torn down on resize */
  gsap.matchMedia().add('(min-width: 1101px)', () => {
    const st = ScrollTrigger.create({
      trigger: '.caps',
      start: 'top top',
      end: 'bottom bottom',
      pin: '.caps__sticky',
      pinSpacing: false
    });
    return () => st.kill(true);
  });
}

/* ─────────────────────────────────────────────
   11 — STATS + PROCESS
   ───────────────────────────────────────────── */
function statsAndProcess() {
  /* ── counters are scrubbed: the numbers climb as you travel the section ── */
  qa('[data-stat]').forEach(stat => {
    const num = q('.stat__num', stat);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: +num.dataset.count, ease: 'none', snap: { v: 1 },
      onUpdate: () => num.textContent = Math.round(obj.v),
      scrollTrigger: {
        trigger: '.stats__grid', start: 'top 88%', end: 'bottom 62%', scrub: 0.4
      }
    });
  });

  ScrollTrigger.batch('[data-stat]', {
    start: 'top 92%', once: true,
    onEnter: batch => gsap.from(batch, {
      yPercent: 40, opacity: 0, duration: 1.1, stagger: 0.12, ease: 'apogee'
    })
  });

  processStack();
}

/* ─────────────────────────────────────────────
   11b — PROCESS STACK
   Four full-bleed panels deal themselves over
   one another while the section is pinned, with
   the scroll snapping to each in turn.
   ───────────────────────────────────────────── */
function processStack() {
  const panels = qa('[data-panel]');
  const fill = q('[data-process-fill]');
  if (!panels.length) return;

  if (reduced) {
    gsap.set(panels, { position: 'relative', yPercent: 0 });
    gsap.set('.process__stack', { height: 'auto' });
    gsap.set(fill, { scaleX: 1 });
    return;
  }

  const last = panels.length - 1;
  gsap.set(panels, { yPercent: i => (i === 0 ? 0 : 100), zIndex: i => i + 1 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '.process__stack',
      start: 'top top',
      end: () => '+=' + last * 100 + '%',
      pin: true,
      scrub: 0.7,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      snap: {
        snapTo: 1 / last,
        duration: { min: 0.15, max: 0.4 },
        delay: 0.08,
        ease: 'power2.inOut'
      },
      onUpdate: self => gsap.set(fill, { scaleX: self.progress })
    }
  });

  panels.forEach((panel, i) => {
    if (!i) return;
    /* the outgoing card settles back into the deck as the next one lands */
    tl.to(panels[i - 1], { yPercent: -8, scale: 0.94, ease: 'none' }, i - 1)
      .to(q('.panel__inner', panels[i - 1]), { opacity: 0.22, ease: 'none' }, i - 1)
      .fromTo(panel, { yPercent: 100 }, { yPercent: 0, ease: 'none' }, i - 1);
  });
}

/* ─────────────────────────────────────────────
   12 — COLLECTIVE PORTRAITS
   One WebGL program per portrait turns the source
   photography into an unstable blue transmission:
   scanlines, signal loss, ghost edges and line tears.
   Rendering is capped at 30fps and parked offscreen.
   ───────────────────────────────────────────── */
function transmissionPortraits() {
  const canvases = qa('[data-matrix-canvas]');
  const section = q('.collective');
  if (!canvases.length || !section || isOff('transmission')) return;

  const VERTEX = [
    'attribute vec2 a_position;',
    'varying vec2 v_uv;',
    'void main(){',
    '  v_uv = a_position * 0.5 + 0.5;',
    '  gl_Position = vec4(a_position, 0.0, 1.0);',
    '}'
  ].join('\n');

  const FRAGMENT = [
    'precision mediump float;',
    'uniform sampler2D u_image;',
    'uniform vec2 u_resolution;',
    'uniform vec2 u_texture;',
    'uniform float u_time;',
    'uniform float u_hover;',
    'uniform float u_seed;',
    'varying vec2 v_uv;',
    '',
    'float hash21(vec2 p){',
    '  p = fract(p * vec2(123.34, 345.45));',
    '  p += dot(p, p + 34.345);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'vec2 coverUv(vec2 uv){',
    '  float canvasAspect = u_resolution.x / max(1.0, u_resolution.y);',
    '  float textureAspect = u_texture.x / max(1.0, u_texture.y);',
    '  if(textureAspect > canvasAspect){',
    '    uv.x = (uv.x - 0.5) * (canvasAspect / textureAspect) + 0.5;',
    '  } else {',
    '    uv.y = (uv.y - 0.5) * (textureAspect / canvasAspect) + 0.5;',
    '  }',
    '  return uv;',
    '}',
    '',
    'void main(){',
    '  vec2 uv = coverUv(v_uv);',
    '  float fastFrame = floor(u_time * 18.0);',
    '  float slowFrame = floor(u_time * 5.0);',
    '  float line = floor(gl_FragCoord.y);',
    '  float band = floor(gl_FragCoord.y / 17.0);',
    '  float stability = smoothstep(0.15, 1.0, u_hover);',
    '',
    '  float tearNoise = hash21(vec2(band + u_seed, slowFrame));',
    '  float tear = step(mix(0.87, 0.982, stability), tearNoise);',
    '  float tearShift = (hash21(vec2(slowFrame + u_seed, band)) - 0.5);',
    '  uv.x += tear * tearShift * mix(0.052, 0.014, stability);',
    '  uv.y += (hash21(vec2(fastFrame, u_seed)) - 0.5) * mix(0.0045, 0.0012, stability);',
    '  float lostHold = step(0.978, hash21(vec2(slowFrame, u_seed * 2.31)));',
    '  uv.y += lostHold * (hash21(vec2(u_seed, slowFrame)) - 0.5) * 0.065;',
    '  uv = clamp(uv, 0.001, 0.999);',
    '',
    '  vec3 source = texture2D(u_image, uv).rgb;',
    '  float luma = dot(source, vec3(0.299, 0.587, 0.114));',
    '  vec2 texel = 1.0 / max(u_texture, vec2(1.0));',
    '  float lumaX = dot(texture2D(u_image, clamp(uv + vec2(texel.x * 2.0, 0.0), 0.001, 0.999)).rgb, vec3(0.299, 0.587, 0.114));',
    '  float lumaY = dot(texture2D(u_image, clamp(uv + vec2(0.0, texel.y * 2.0), 0.001, 0.999)).rgb, vec3(0.299, 0.587, 0.114));',
    '  float edge = min(1.0, (abs(luma - lumaX) + abs(luma - lumaY)) * 5.0);',
    '  float tonal = floor(smoothstep(0.018, 0.95, luma) * 12.0) / 11.0;',
    '  vec3 blue = vec3(0.25, 0.76, 1.0);',
    '  vec3 colour = mix(vec3(0.003, 0.012, 0.021), blue * 0.69, tonal);',
    '  colour += blue * edge * 0.58;',
    '',
    '  float scan = mix(0.68, 1.0, step(1.0, mod(line, 3.0)));',
    '  float rollingLine = exp(-abs(fract(v_uv.y + u_time * 0.135) - 0.5) * 72.0);',
    '  float dropout = step(mix(0.91, 0.987, stability), hash21(vec2(band, slowFrame + u_seed)));',
    '  float streak = step(0.992, hash21(vec2(line + u_seed, slowFrame * 1.7)));',
    '  float staticNoise = hash21(gl_FragCoord.xy + vec2(fastFrame * 7.13, u_seed * 19.7));',
    '  float snow = step(mix(0.958, 0.994, stability), staticNoise);',
    '  colour *= scan;',
    '  colour *= 1.0 - dropout * mix(0.72, 0.38, stability);',
    '  colour += blue * rollingLine * 0.22;',
    '  colour += blue * streak * mix(0.7, 0.28, stability);',
    '  colour += vec3(0.76, 0.92, 1.0) * snow * mix(0.68, 0.22, stability);',
    '',
    '  float flicker = mix(0.89, 1.0, hash21(vec2(fastFrame, u_seed + 4.0)));',
    '  colour *= mix(flicker, 1.0, stability * 0.62);',
    '  float vignette = 1.0 - smoothstep(0.30, 0.82, length(v_uv - 0.5) * 1.12);',
    '  colour *= 0.72 + vignette * 0.28;',
    '  gl_FragColor = vec4(colour, 1.0);',
    '}'
  ].join('\n');

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('[apogee] portrait shader:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const createState = (canvas, index) => {
    const face = canvas.closest('.person__face');
    const person = canvas.closest('[data-person]');
    const image = q('[data-matrix-source]', face);
    const portrait = canvas.closest('[data-person-flip]');
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false,
      stencil: false, powerPreference: 'low-power'
    });
    if (!gl || !face || !person || !image || !portrait) return null;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('[apogee] portrait program:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }

    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 1, -1, -1, 1,
      -1, 1, 1, -1, 1, 1
    ]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
      new Uint8Array([2, 7, 3, 255]));

    const state = {
      canvas, face, person, image, portrait, gl, program, texture,
      seed: Number(person.dataset.matrixSeed) || index + 1,
      ready: false, hover: 0.2, hoverTarget: 0.2,
      uniforms: {
        image: gl.getUniformLocation(program, 'u_image'),
        resolution: gl.getUniformLocation(program, 'u_resolution'),
        texture: gl.getUniformLocation(program, 'u_texture'),
        time: gl.getUniformLocation(program, 'u_time'),
        hover: gl.getUniformLocation(program, 'u_hover'),
        seed: gl.getUniformLocation(program, 'u_seed')
      }
    };

    const upload = () => {
      if (!image.naturalWidth) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      state.ready = true;
      renderState(state, reduced ? 2.2 : performance.now() * 0.001);
    };

    if (image.complete && image.naturalWidth) upload();
    else image.addEventListener('load', upload, { once: true });

    const engage = () => { state.hoverTarget = 1; };
    const release = () => { state.hoverTarget = 0.2; };
    portrait.addEventListener('pointerenter', engage);
    portrait.addEventListener('pointerleave', release);
    portrait.addEventListener('focus', engage);
    portrait.addEventListener('blur', release);
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      state.ready = false;
      face.classList.remove('is-webgl');
    });

    new ResizeObserver(() => {
      if (state.ready && (reduced || !matrixActive)) {
        renderState(state, reduced ? 2.2 : performance.now() * 0.001);
      }
    }).observe(face);

    return state;
  };

  function sizeState(state) {
    const rect = state.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (state.canvas.width !== width || state.canvas.height !== height) {
      state.canvas.width = width;
      state.canvas.height = height;
    }
    state.gl.viewport(0, 0, width, height);
    return true;
  }

  function renderState(state, time) {
    if (!state.ready || !sizeState(state)) return;
    const { gl, uniforms, image } = state;
    gl.useProgram(state.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, state.texture);
    gl.uniform1i(uniforms.image, 0);
    gl.uniform2f(uniforms.resolution, state.canvas.width, state.canvas.height);
    gl.uniform2f(uniforms.texture, image.naturalWidth, image.naturalHeight);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.hover, state.hover);
    gl.uniform1f(uniforms.seed, state.seed);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    state.face.classList.add('is-webgl');
  }

  let matrixActive = false, matrixRaf = 0, matrixLast = -Infinity;
  const states = canvases.map(createState).filter(Boolean);
  if (!states.length) return;

  const frame = ms => {
    if (!matrixActive || document.hidden) { matrixRaf = 0; return; }
    if (ms - matrixLast >= 32) {
      states.forEach(state => {
        state.hover += (state.hoverTarget - state.hover) * 0.12;
        renderState(state, ms * 0.001);
      });
      matrixLast = ms;
    }
    matrixRaf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (!matrixActive || matrixRaf || document.hidden || reduced) return;
    matrixRaf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (matrixRaf) cancelAnimationFrame(matrixRaf);
    matrixRaf = 0;
  };

  new IntersectionObserver(([entry]) => {
    matrixActive = entry.isIntersecting;
    if (reduced) states.forEach(state => renderState(state, 2.2));
    else matrixActive ? start() : stop();
  }, { rootMargin: '30% 0px' }).observe(section);

  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
}

/* ─────────────────────────────────────────────
   12b — COLLECTIVE: Flip view toggle, batch
         reveal, Draggable recognition strip
   ───────────────────────────────────────────── */
function collective() {
  const container = q('[data-people]');
  const people = qa('[data-person]');
  const buttons = qa('.collective__toggle button');

  /* reveal */
  ScrollTrigger.batch(people, {
    start: 'top 92%',
    once: true,
    onEnter: batch => gsap.from(batch, {
      yPercent: 22, opacity: 0, duration: 1.1, stagger: 0.07, ease: 'apogee'
    })
  });
  /* the reveal targets the face, not the button — a clip-path on a
     preserve-3d element would break the backface of the flip */
  qa('.person__face').forEach(p => {
    gsap.from(p, {
      clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'apogee',
      scrollTrigger: { trigger: p, start: 'top 94%', once: true }
    });
  });

  /* ── click a portrait to flip it over to that person's notes ── */
  const portraits = qa('[data-person-flip]');

  /* overwrite:true throughout — a half-finished flip must lose to the new one,
     otherwise the slower tween keeps writing and the card ends up face-down */
  const setFlip = (p, flipped) => {
    p.classList.toggle('is-flipped', flipped);
    gsap.to(p, { rotationY: flipped ? 180 : 0, duration: 0.85, ease: 'apogee', overwrite: true });
    gsap.fromTo(q('.person__bio', p),
      { opacity: flipped ? 0 : 1, y: flipped ? 12 : 0 },
      { opacity: flipped ? 1 : 0, y: 0, duration: 0.6, delay: flipped ? 0.34 : 0,
        ease: 'apogee', overwrite: true });
  };
  const resetFlips = except => portraits.forEach(p => {
    if (p !== except && p.classList.contains('is-flipped')) setFlip(p, false);
  });

  /* Flip writes its own transforms, so any flip must be undone instantly
     before the state is captured — an in-flight rotationY would survive it */
  const hardResetFlips = () => portraits.forEach(p => {
    if (!p.classList.contains('is-flipped')) return;
    p.classList.remove('is-flipped');
    gsap.set(p, { rotationY: 0, overwrite: true });
    gsap.set(q('.person__bio', p), { opacity: 0, y: 0, overwrite: true });
  });

  portraits.forEach(portrait => {
    gsap.set(portrait, { transformPerspective: 900 });
    portrait.addEventListener('click', () => {
      if (container.classList.contains('is-index')) return;
      const flipped = !portrait.classList.contains('is-flipped');
      resetFlips(portrait);                        // only one open at a time
      setFlip(portrait, flipped);
    });
  });

  /* Flip: grid ⇄ index without a reflow you can see */
  buttons.forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('is-active')) return;
    const view = btn.dataset.view;

    hardResetFlips();                              // a 3D-flipped card can't be Flipped
    const state = Flip.getState(people.concat(qa('.person__portrait, .person h3, .person__role')), {
      props: 'fontSize,borderRadius'
    });

    buttons.forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    container.classList.toggle('is-grid', view === 'grid');
    container.classList.toggle('is-index', view === 'index');

    Flip.from(state, {
      duration: 0.85,
      ease: 'power3.inOut',
      stagger: 0.02,
      absolute: true,
      nested: true,
      onComplete: () => ScrollTrigger.refresh()
    });
  }));

  /* Draggable + Inertia recognition strip */
  const strip = q('[data-recog]');
  const viewport = q('.recog__viewport');
  const bounds = () => ({ minX: Math.min(0, viewport.clientWidth - strip.scrollWidth - 40), maxX: 0 });

  Draggable.create(strip, {
    type: 'x',
    inertia: true,
    edgeResistance: 0.85,
    bounds: bounds(),
    /* dragClickables stays on, so a flick drags and a tap still clicks a pill */
    onDragStart: () => gsap.to('.recog__track button', { scaleX: 0.96, scaleY: 0.96, duration: 0.4, stagger: 0.01 }),
    onRelease: () => gsap.to('.recog__track button', { scaleX: 1, scaleY: 1, duration: 0.6, stagger: 0.01 })
  });
  ScrollTrigger.addEventListener('refresh', () => {
    Draggable.get(strip)?.applyBounds(bounds());
  });

  /* ── click a pill to scramble it into the full citation, then back ── */
  qa('[data-award]').forEach(pill => {
    const label = pill.textContent.trim();
    const detail = pill.dataset.award;
    let showing = false, revert;

    /* the pill changes width, so re-measure the drag bounds when it settles */
    const swap = to => gsap.to(pill, {
      duration: 0.55, ease: 'none', overwrite: true,
      scrambleText: { text: to, chars: 'upperCase', speed: 0.7 },
      onComplete: () => Draggable.get(strip)?.applyBounds(bounds())
    });

    pill.addEventListener('click', () => {
      revert?.kill();
      showing = !showing;
      pill.classList.toggle('is-detail', showing);
      swap(showing ? detail : label);
      if (showing) revert = gsap.delayedCall(3.4, () => {
        showing = false;
        pill.classList.remove('is-detail');
        swap(label);
      });
    });
  });

  /* nudge it on entry so it reads as draggable */
  gsap.fromTo(strip, { x: 0 }, {
    x: -70, duration: 1.6, ease: 'apogee', yoyo: true, repeat: 1,
    scrollTrigger: { trigger: '.recog', start: 'top 80%', once: true }
  });
}

/* ─────────────────────────────────────────────
   13 — CONTACT + FOOTER
   ───────────────────────────────────────────── */
function contact() {
  /* status line cycles through live availability */
  const status = q('[data-status]');
  const msgs = ['OPEN FOR 2026', 'TAKING BRIEFS', '2 SLOTS LEFT', 'Q3 BOOKED'];
  const st = gsap.timeline({ repeat: -1, repeatDelay: 2.6 });
  msgs.forEach((m, i) => st.to(status, {
    duration: 0.8, ease: 'none',
    scrambleText: { text: m, chars: 'upperCase', speed: 0.55 }
  }, i * 3.4));

  /* ScrollSmoother parallax effects — depth without a single scroll listener */
  if (smoother && !isOff('effects')) {
    /* only on elements outside a pin — ScrollSmoother effects and
       ScrollTrigger pinning both own the transform and will fight */
    smoother.effects('.footer__word', { speed: 0.8 });
    smoother.effects('.stats__grid', { speed: 0.96 });
    smoother.effects('.collective__head', { speed: 0.95 });
  }

  gsap.from('.footer__word', {
    scaleX: 1.14, scaleY: 1.14, opacity: 0, duration: 1.6, ease: 'apogee',
    scrollTrigger: { trigger: '.footer', start: 'top 95%', once: true }
  });
  gsap.from('.footer__base > *', {
    opacity: 0, y: 18, duration: 0.9, stagger: 0.08,
    scrollTrigger: { trigger: '.footer__base', start: 'top 96%', once: true }
  });
  gsap.from('.contact__mail', {
    yPercent: 40, opacity: 0, duration: 1.2, ease: 'apogee',
    scrollTrigger: { trigger: '.contact__mail', start: 'top 90%', once: true }
  });
  gsap.from('.contact__cols > div', {
    y: 26, opacity: 0, duration: 1, stagger: 0.08,
    scrollTrigger: { trigger: '.contact__cols', start: 'top 92%', once: true }
  });
}

/* ─────────────────────────────────────────────
   14 — TOAST
   One shared confirmation line for anything that
   acts without navigating.
   ───────────────────────────────────────────── */
const toast = (() => {
  const el = q('[data-toast]');
  const text = q('[data-toast-text]');
  let hide;

  return msg => {
    text.textContent = msg;
    hide?.kill();
    gsap.killTweensOf(el);
    gsap.timeline()
      .fromTo(el, { yPercent: 120, opacity: 0 },
                  { yPercent: 0, opacity: 1, duration: 0.6, ease: 'snapBack' });
    hide = gsap.delayedCall(2.6, () =>
      gsap.to(el, { yPercent: 120, opacity: 0, duration: 0.45, ease: 'apogee' }));
  };
})();

/* ─────────────────────────────────────────────
   15 — CASE STUDY OVERLAY
   The clicked artwork flies out of the gallery
   into the panel, then back again on close.
   ───────────────────────────────────────────── */
const CASES = {
  helios: {
    idx: '01', year: '2025', title: 'Helios',
    lede: 'An identity and motion system for a distributed solar utility selling something nobody can see.',
    facts: [['Client', 'Helios Energy'], ['Scope', 'Brand system, motion, web'],
            ['Markets', '9 across Europe'], ['Team', '6 people, 3 cities']],
    text: 'The category was drowning in gradients and stock photography of hands holding seedlings. We went the other way: one geometric sun, one horizon rule, one vermillion. The motion principle is a single sunrise easing curve, applied everywhere from the loading state to the annual report cover.'
  },
  nocturne: {
    idx: '02', year: '2025', title: 'Nocturne',
    lede: 'An independent record label rebuilt around one custom grotesk and a sleeve grid that never repeats.',
    facts: [['Client', 'Nocturne Records'], ['Scope', 'Identity, type design, packaging'],
            ['Releases', '40 sleeves generated'], ['Team', '4 people']],
    text: 'Every sleeve is the same four concentric rings at a different scale and rotation, so a shelf of releases reads as one label from across the room and as forty distinct records up close. The typeface, Nocturne Grotesk, ships with the label and is theirs outright.'
  },
  vantage: {
    idx: '03', year: '2024', title: 'Vantage',
    lede: 'A rebrand and design system for a platform managing forty billion dollars of other people\'s money.',
    facts: [['Client', 'Vantage'], ['Scope', 'Strategy, design system, product'],
            ['Components', '148 tokenised'], ['Team', '9 people']],
    text: 'Financial platforms fail on trust, not features. We rebuilt the visual language around legibility at data density — tabular figures everywhere, one accent reserved exclusively for money moving, and a component library the client\'s own engineers extended within a month of handover.'
  },
  kosmo: {
    idx: '04', year: '2024', title: 'Kosmo',
    lede: 'The launch campaign and film direction for the first commercial low-orbit passenger flight.',
    facts: [['Client', 'Kosmo'], ['Scope', 'Art direction, film, sound'],
            ['Deliverables', '3 films, 240 assets'], ['Team', '12 people']],
    text: 'No CGI rockets. The campaign is built entirely from the geometry of ascent — a triangle inside a circle, held for eleven seconds while the sound design does the work. It ran in four markets and sold out the first two flights in nine days.'
  },
  atlas: {
    idx: '05', year: '2023', title: 'Atlas Foundry',
    lede: 'A variable typeface family, and the shop that sells it.',
    facts: [['Client', 'Atlas Foundry'], ['Scope', 'Type design, identity, e-commerce'],
            ['Family', '3 axes, 54 instances'], ['Team', '5 people']],
    text: 'We drew the lowercase a for six weeks before anything else happened. Atlas ships as a three-axis variable font with the sources included, sold through a storefront that lets you type your own words into the specimen before you buy.'
  }
};

/* The transform that would sit `el` exactly on top of `target`, in el's own
   untransformed frame. Computed by hand rather than via Flip: Flip.fit only
   accepts an element or a Flip state (a DOMRect throws), and Flip.from
   silently no-ops when the source lives inside a pinned, transformed
   container — which is exactly where these gallery cards live. */
function offsetTo(el, target) {
  const cur = el.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const sx = gsap.getProperty(el, 'scaleX') || 1;
  const sy = gsap.getProperty(el, 'scaleY') || 1;
  const baseW = cur.width / sx;
  const baseH = cur.height / sy;
  return {
    x: (to.left + to.width / 2) - (cur.left + cur.width / 2) + (gsap.getProperty(el, 'x') || 0),
    y: (to.top + to.height / 2) - (cur.top + cur.height / 2) + (gsap.getProperty(el, 'y') || 0),
    scaleX: to.width / baseW,
    scaleY: to.height / baseH
  };
}

function caseStudies() {
  const overlay = q('[data-case]');
  const holder = q('[data-case-visual]');
  const body = q('.case__body');
  let source = null;                              // the card we flew out of
  let busy = false;

  /* Scroll lock. ScrollSmoother.paused(true) already blocks the wheel and any
     native scrollTop, so no CSS lock is needed — and adding one would remove
     the scrollbar, widen the viewport by its 15px and shift the whole page
     underneath the scrim. Only the reduced-motion path (no smoother) needs
     overflow:hidden, and there the gutter is paid back as padding. */
  const lockScroll = on => {
    if (smoother) { smoother.paused(on); return; }
    if (on) {
      const gutter = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.paddingRight = gutter ? `${gutter}px` : '';
      document.body.classList.add('case-open');
    } else {
      document.body.classList.remove('case-open');
      document.body.style.paddingRight = '';
    }
  };

  const setText = d => {
    q('[data-case-idx]').textContent = d.idx;
    q('[data-case-year]').textContent = d.year;
    q('[data-case-title]').textContent = d.title;
    q('[data-case-lede]').textContent = d.lede;
    q('[data-case-text]').textContent = d.text;
    q('[data-case-facts]').innerHTML = d.facts
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  };

  function open(id, btn) {
    if (busy || !CASES[id]) return;
    busy = true;
    source = btn;
    setText(CASES[id]);

    holder.innerHTML = btn.innerHTML;             // clone the artwork, leave the card intact
    /* the gallery card's artwork carries the inner-parallax transform
       (scale 1.1 plus an x offset that depends on scroll position, and 1.17
       while hovered). The case study wants the whole composition, uncropped. */
    holder.querySelector('.proj__art')?.removeAttribute('style');

    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    lockScroll(true);

    const from = offsetTo(holder, btn);

    gsap.timeline({
      onComplete: () => {
        gsap.set(holder, { clearProps: 'transform,translate,rotate,scale' });
        busy = false;
        q('.case__close').focus();
      }
    })
      .fromTo(q('.case__scrim'), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'apogee' }, 0)
      /* fly the clone in from the card it was struck from */
      .fromTo(holder, from,
        { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.9, ease: 'apogee' }, 0.05)
      /* fromTo, never from: close() leaves these at opacity 0, so a from()
         tween would read 0 as the destination and the panel would open blank
         on every visit after the first. */
      .fromTo(body.children, { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, stagger: 0.05, ease: 'apogee' }, 0.35)
      .fromTo('.case__close', { scale: 0, rotate: -90 },
        { scale: 1, rotate: 0, duration: 0.6, ease: 'snapBack' }, 0.4);
  }

  function close() {
    if (busy || !overlay.classList.contains('is-open')) return;
    busy = true;

    gsap.timeline({
      onComplete: () => {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        holder.innerHTML = '';
        gsap.set(holder, { clearProps: 'all' });
        lockScroll(false);
        busy = false;
        source?.focus();
      }
    })
      .to(body.children, { y: 18, opacity: 0, duration: 0.35, stagger: 0.03, ease: 'apogee' }, 0)
      .to('.case__close', { scale: 0, duration: 0.3 }, 0)
      /* fly the clone back onto its card */
      .to(holder, { ...offsetTo(holder, source), duration: 0.6, ease: 'apogee' }, 0.1)
      .to(q('.case__scrim'), { opacity: 0, duration: 0.4, ease: 'apogee' }, 0.3);
  }

  qa('[data-proj-open]').forEach(btn =>
    btn.addEventListener('click', () => open(btn.dataset.projOpen, btn)));

  qa('[data-case-close]').forEach(el => el.addEventListener('click', () => close()));

  /* the CTA closes first, then scrolls — doing both at once would fight the
     smoother, which stays paused until the close animation finishes */
  q('[data-case-cta]')?.addEventListener('click', e => {
    e.preventDefault();
    close();
    gsap.delayedCall(0.8, () => {
      const target = q('#contact');
      if (smoother) smoother.scrollTo(target, true, 'top 0px');
      else gsap.to(window, { scrollTo: { y: target, autoKill: false }, duration: 1.2 });
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
  });
}

/* ─────────────────────────────────────────────
   16 — COPY TO CLIPBOARD
   ───────────────────────────────────────────── */
function copyables() {
  qa('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      const note = btn.dataset.copyNote || 'Copied';
      try {
        await navigator.clipboard.writeText(value);
        toast(`${note} copied — ${value}`);
      } catch {
        toast(`${note} — ${value}`);             // clipboard blocked: still show the value
      }
      gsap.fromTo(btn, { color: 'var(--accent)' },
        { color: 'inherit', duration: 1.2, ease: 'apogee' });
    });
  });
}

/* ─────────────────────────────────────────────
   17 — SMALL PROMISES KEPT
   Anything that looks clickable does something:
   the hero wordmark really does drag, the footer
   wordmark really does go back up.
   ───────────────────────────────────────────── */
function affordances() {
  /* footer wordmark → top */
  q('[data-top]')?.addEventListener('click', () => {
    if (smoother) smoother.scrollTo(0, true);
    else gsap.to(window, { scrollTo: 0, duration: 1.2, ease: 'apogee' });
  });

  /* the hero wordmark advertises "drag", so let it be dragged */
  if (reduced || !window.matchMedia('(pointer:fine)').matches) return;
  const line = q('.hero__title-line');

  Draggable.create(line, {
    type: 'x,y',
    inertia: true,
    edgeResistance: 0.72,
    bounds: { minX: -90, maxX: 90, minY: -60, maxY: 60 },
    onPress: () => gsap.to('[data-hero-char]', {
      scaleY: 0.94, duration: 0.4, stagger: { each: 0.02, from: 'center' }, ease: 'apogee'
    }),
    onRelease() {
      gsap.to(this.target, { x: 0, y: 0, duration: 1.5, ease: 'elastic.out(1, 0.42)' });
      gsap.to('[data-hero-char]', {
        scaleY: 1, duration: 0.9, stagger: { each: 0.03, from: 'center' }, ease: 'apogee'
      });
    }
  });
}


/* ─────────────────────────────────────────────
   18 — SCROLL DIAL
   Page progress as an orbit: the arc draws, the
   satellite rides a MotionPath, and the readout
   counts — all three scrubbed off one trigger.
   ───────────────────────────────────────────── */
function dial() {
  const el = q('[data-dial]');
  if (!el || reduced || isOff('dial')) { el?.remove(); return; }

  const arc = q('.dial__arc');
  const num = q('[data-dial-num]');
  const CIRCUMFERENCE = 2 * Math.PI * 37;

  /* a paused tween whose progress we drive by hand */
  const ride = gsap.to('.dial__sat', {
    motionPath: { path: '#dialPath', align: '#dialPath', alignOrigin: [0.5, 0.5] },
    ease: 'none', paused: true
  });
  gsap.set(arc, { strokeDasharray: CIRCUMFERENCE, strokeDashoffset: CIRCUMFERENCE });

  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: self => {
      const p = self.progress;
      ride.progress(p);
      gsap.set(arc, { strokeDashoffset: CIRCUMFERENCE * (1 - p) });
      num.textContent = String(Math.round(p * 100)).padStart(2, '0');
    }
  });

  gsap.to(el, { opacity: 1, duration: 0.8, delay: reduced ? 0 : 4.2, ease: 'apogee' });
}


/* ─────────────────────────────────────────────
   19 — SCROLL CRAFT
   The cross-cutting kinetics: display type leans
   into the scroll, section numerals roll in, and
   the contact headline assembles on scrub.
   ───────────────────────────────────────────── */
function scrollCraft() {
  if (reduced) return;

  /* Every big face leans with the scroll and settles when it stops — but only
     the ones actually on screen. Writing skewY to all thirty of them, most of
     which sit thousands of pixels away, forces a whole-document style recalc
     on every scroll frame; in view there are rarely more than four. */
  const leaning = qa('.panel__title, .cap__name, .contact__title, .work__end h3, .proj h3, .tenet h3');
  if (leaning.length) {
    const setters = new Map();
    const inView = new Set();

    leaning.forEach(el => {
      setters.set(el, gsap.quickTo(el, 'skewY', { duration: 0.65, ease: 'power3' }));
      const track = self => (self.isActive ? inView.add(el) : inView.delete(el));
      ScrollTrigger.create({
        trigger: el, start: 'top bottom', end: 'bottom top',
        onToggle: track, onRefresh: track
      });
    });

    let last = 0;
    const leanAll = v => inView.forEach(el => setters.get(el)(v));

    ScrollTrigger.create({
      onUpdate: self => {
        const v = gsap.utils.clamp(-5, 5, self.getVelocity() / -460);
        if (Math.abs(v - last) < 0.01) return;   // idle: never touch the DOM
        last = v;
        leanAll(v);
      }
    });
    ScrollTrigger.addEventListener('scrollEnd', () => { if (last) { leanAll(0); last = 0; } });
  }

  /* the technical numerals roll into place like a counter */
  qa('.sec-head__idx').forEach(idx => {
    const text = idx.textContent;
    gsap.to(idx, {
      duration: 0.8, ease: 'none',
      scrambleText: { text, chars: '0123456789', speed: 0.8 },
      scrollTrigger: { trigger: idx.closest('.sec-head'), start: 'top 92%', once: true }
    });
  });

  /* the contact headline assembles character by character, scrubbed */
  const chars = qa('.contact__title .split-char');
  if (chars.length) {
    gsap.from(chars, {
      yPercent: 110, opacity: 0, ease: 'none', stagger: 0.4,
      scrollTrigger: {
        trigger: '.contact__title',
        start: 'top 95%', end: 'top 30%',
        scrub: 0.6, invalidateOnRefresh: true
      }
    });
  }
}

/* ─────────────────────────────────────────────
   BOOT
   ───────────────────────────────────────────── */
document.fonts.ready.then(() => {
  buildSplits();
  hero();
  cursor();
  navigation();
  ticker();
  manifesto();
  work();
  capabilitySignal();
  capabilities();
  statsAndProcess();
  transmissionPortraits();
  collective();
  contact();
  caseStudies();
  copyables();
  affordances();
  dial();
  scrollCraft();

  ScrollTrigger.refresh();

  if (reduced) {
    /* nothing to reveal — no intro ran, so every element is already at rest */
    q('.loader')?.remove();
    q('.hero__title-line')?.classList.add('is-unmasked');
    gsap.set('.cap__body', { opacity: 1 });
    gsap.set('.cursor', { display: 'none' });
  } else {
    intro();
  }
});
