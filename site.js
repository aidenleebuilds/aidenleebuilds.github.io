// Page behaviour that is not the hook. The hook runs from an inline script in
// the <head> so it can never be stranded by a script that fails to arrive;
// everything slower than first paint lives here.
//
// Two independent jobs, because they answer to different readers:
//   • the picks are the index of a room. Every panel in the room is open, so
//     a pick is a jump down to one, and the row marks whichever panel is
//     being read. That is navigation, so it runs for everyone.
//   • the reveals ink panels and sections in as you reach them. That is
//     motion, so it checks first and does nothing when motion is unwelcome.
// With no JS at all, both degrade to the same page: every panel simply there,
// and the picks are ordinary anchors down to them.

// ---- The picks ------------------------------------------------------------
(() => {
  const list = document.querySelector('.picks');
  const panels = [...document.querySelectorAll('.panel')];
  if (!list || panels.length < 2) return;

  const picks = [...list.querySelectorAll('.pick')];
  const pickFor = new Map(picks.map((pick) => [pick.getAttribute('href').slice(1), pick]));

  const mark = (id) => {
    const target = pickFor.get(id);
    picks.forEach((pick) => {
      const on = pick === target;
      pick.classList.toggle('is-on', on);
      if (on) pick.setAttribute('aria-current', 'true');
      else pick.removeAttribute('aria-current');
    });
  };

  // Mark the panel being read. A band would leave the mark stale wherever no
  // panel happens to cross it — at the very top of the page, most of all — so
  // the mark is worked out from geometry: the last panel to have started above
  // the reading line, and the first panel before any of them has.
  let queued = false;
  const update = () => {
    queued = false;
    const line = innerHeight * 0.35;
    let current = panels[0];
    for (const panel of panels) {
      if (panel.getBoundingClientRect().top <= line) current = panel;
    }
    mark(current.id);
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  update();
})();

// ---- The picks row, once it sticks ----------------------------------------
// The row is sticky in CSS alone, and works there with no script at all. Two
// things still need measuring, because CSS cannot do either:
//
//   • whether it is currently stuck. There is no selector for that state, so
//     an empty line rendered just above the bar is watched instead: when it
//     leaves the top of the screen the bar has caught, and it lays its ground
//     down so the panels do not show through it.
//   • how tall it is. A jump to a panel has to land the panel's title below
//     the bar rather than behind it, so the measured height is published as
//     --picks-h for the scroll-margin in styles.css to use.
(() => {
  const bar = document.querySelector('.picks-bar');
  const sentinel = document.querySelector('.picks-sentinel');
  if (!bar) return;

  const measure = () => {
    document.documentElement.style.setProperty('--picks-h', `${bar.offsetHeight}px`);
  };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(bar);
  else addEventListener('resize', measure);

  if (!sentinel || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([entry]) => {
    bar.classList.toggle('is-stuck', !entry.isIntersecting);
  }, { threshold: 0 }).observe(sentinel);
})();

// ---- The still that becomes the talk --------------------------------------
// The play control is a real link to YouTube, so with no script it still takes
// a reader to the talk. With one, the click is taken here and the player is
// put in the still's place instead — which is also why nothing is requested
// from YouTube until someone actually asks: no player, no cookie, no request
// on a page that is mostly read by people who will never press it.
(() => {
  for (const figure of document.querySelectorAll('[data-video]')) {
    const play = figure.querySelector('.video-play');
    if (!play) continue;

    play.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();

      const frame = document.createElement('iframe');
      frame.className = 'video-frame';
      frame.src = `https://www.youtube-nocookie.com/embed/${figure.dataset.video}`
        + '?autoplay=1&rel=0';
      frame.title = figure.dataset.videoTitle || 'Video';
      frame.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';

      figure.replaceChildren(frame);
      figure.classList.remove('is-video');
      // The click came from a control that no longer exists, so focus would be
      // dropped back on the body. Hand it to the player instead.
      frame.focus({ preventScroll: true });
    });
  }
})();

// ---- The address, taken in one click --------------------------------------
// content.js has said since round 3 why the address is printed under the
// button: "a mailto: on a machine with no mail client set up does nothing at
// all, silently — a reader on a locked-down work laptop has to be able to copy
// it instead." That reader still had to drag-select it by hand. One press now
// takes the whole thing.
//
// The control is built here rather than written into the page, so a reader
// with no script is never handed a button that cannot do anything — they get
// the same `user-select: all` paragraph they always did. And if the clipboard
// is refused, which on a locked-down laptop is exactly the reader this is for,
// it selects the address instead of claiming a copy that did not happen.
(() => {
  for (const note of document.querySelectorAll('.cta-note')) {
    const address = note.textContent.trim();
    if (!address) continue;

    const text = document.createElement('span');
    text.className = 'cta-copy-text';
    text.textContent = address;

    // The confirmation, drawn rather than written — in the same 48-unit
    // geometry, 2.5-unit stroke and square ends as every other mark here. It
    // carries no text, so the no-script page and this one still say exactly
    // the same words, which is a rule the whole site is held to.
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    tick.setAttribute('class', 'icon cta-copy-tick');
    tick.setAttribute('viewBox', '0 0 48 48');
    tick.setAttribute('fill', 'none');
    tick.setAttribute('stroke', 'currentColor');
    tick.setAttribute('stroke-width', '2.5');
    tick.setAttribute('stroke-linecap', 'square');
    tick.setAttribute('stroke-linejoin', 'miter');
    tick.setAttribute('aria-hidden', 'true');
    tick.setAttribute('focusable', 'false');
    const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    stroke.setAttribute('d', 'M8 25l11 11L40 15');
    tick.append(stroke);

    const copy = document.createElement('button');
    copy.type = 'button';                 // never submit a form it may land in
    copy.className = 'cta-copy';
    copy.setAttribute('aria-label', `Copy email address ${address}`);
    copy.append(tick, text);

    const said = document.createElement('span');
    said.className = 'cta-copy-said';
    said.setAttribute('aria-live', 'polite');

    note.replaceChildren(copy, said);

    let timer;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        // Throws synchronously where navigator.clipboard does not exist at
        // all, and rejects where it exists and is denied. Both land here.
        await navigator.clipboard.writeText(address);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(text);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        return;
      }
      copy.classList.add('is-copied');
      said.textContent = 'Copied';
      // Then hand the address back. A control stuck on "Copied" tells the next
      // reader nothing, and announces nothing the next time it is pressed.
      timer = setTimeout(() => {
        copy.classList.remove('is-copied');
        said.textContent = '';
      }, 2000);
    });
  }
})();

// ---- Turning the motion down ----------------------------------------------
// One button, bottom right, on every page, remembered between visits. It is
// the same stillness prefers-reduced-motion buys, for a reader who has not set
// that at the OS level but wants it here.
//
// `motion.still` is the one answer every loop in this file asks, so a loop
// never has to be told twice: the glow and the swells check it each frame and
// simply stop writing.
const motion = (() => {
  const root = document.documentElement;
  const KEY = 'aiden:reduce-motion';
  const asked = matchMedia('(prefers-reduced-motion: reduce)');

  let off = false;
  try { off = localStorage.getItem(KEY) === '1'; } catch { /* private window */ }

  const api = { get still() { return off || asked.matches; } };

  const apply = () => root.classList.toggle('reduce-motion', off);
  apply();

  addEventListener('DOMContentLoaded', () => {
    const b = document.querySelector('.motion-toggle');
    if (!b) return;
    // Nothing to offer a reader whose system already asked for stillness —
    // it stays hidden, exactly as it is for a reader with no script at all.
    if (asked.matches) return;

    const word = b.querySelector('.motion-word');
    const label = () => {
      // Both strings ship on the element from content.js, so this reveals
      // words the page already had rather than inventing any.
      word.textContent = off ? b.dataset.off : b.dataset.on;
      b.setAttribute('aria-pressed', String(off));
      b.setAttribute('aria-label', off ? b.dataset.labelOff : b.dataset.labelOn);
    };
    label();
    b.hidden = false;
    b.addEventListener('click', () => {
      off = !off;
      try { localStorage.setItem(KEY, off ? '1' : '0'); } catch { /* private window */ }
      apply();
      label();
    });
  }, { once: true });

  return api;
})();

// ---- The waves, and the hand that moves them ------------------------------
// Three long bands of light rolling through the blue, and a pointer that
// drags them out of shape as it passes.
//
// There was a glow under the cursor before this. A light AND a disturbance in
// the same place were two answers to one gesture, and neither was the better
// for the other being there — so the light went and the water kept the hand.
//
// The distortion is honest about what a background gradient can do: a radial
// gradient has one centre, so a band cannot ripple locally. What it can do is
// lean, swell and stretch — the band nearest the hand is pulled toward it,
// bulges to nearly twice its height and narrows, which reads as water heaping
// up where something is dragging through it. Bands further away are untouched,
// so the disturbance is local even though each band moves as a whole.
//
// Painted by the page's own background like everything else here, so there is
// nothing in front of the words, nothing to strand, and no stacking order to
// get wrong. Script, a fine pointer, no reduced-motion request.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const t0 = performance.now();
  let n = 0;

  // The hand, in percentages of the viewport, so it is in the same units the
  // bands are positioned in. Off-board until it actually arrives.
  let hx = 50, hy = -999, gx = 50, gy = -999;
  if (fine) {
    addEventListener('pointermove', (e) => {
      hx = (e.clientX / innerWidth) * 100;
      hy = (e.clientY / innerHeight) * 100;
      if (gy < -100) { gx = hx; gy = hy; }   // arrive, do not sweep in
    }, { passive: true });
  }

  // How much a band at `y` answers the hand: everything within 18% of the
  // screen, nothing past 42%, smoothly in between.
  const REACH = 42;
  const pull = (y) => {
    if (gy < -100) return 0;
    const d = Math.abs(gy - y);
    if (d >= REACH) return 0;
    const t = 1 - d / REACH;
    return t * t;                            // falls away fast, so it is local
  };

  const band = (key, x, y, w, h, lean, heap) => {
    const p = pull(y);
    root.style.setProperty(`--w${key}-x`, `${(x + (gx - x) * lean * p).toFixed(2)}%`);
    root.style.setProperty(`--w${key}-y`, `${(y + (gy - y) * 0.30 * p).toFixed(2)}%`);
    root.style.setProperty(`--w${key}-h`, `${(h * (1 + heap * p)).toFixed(2)}%`);
    // Heaping up costs it width: the light has to come from somewhere.
    root.style.setProperty(`--w${key}-w`, `${(w * (1 - 0.22 * p)).toFixed(2)}%`);
  };

  // Turning the motion down used to leave the glow frozen mid-page, which
  // read as broken rather than off. The bands get the same courtesy: they go
  // back to their resting shape instead of stopping wherever the hand last
  // had them.
  let rested = false;
  const rest = () => {
    band('a', 30, 60, 82, 14, 0, 0);
    band('b', 66, 74, 96, 11, 0, 0);
    band('c', 40, 88, 72, 16, 0, 0);
  };

  // The displacement map's noise field, slid at a constant rate so the
  // ripples travel along the bands. This was a sine on baseFrequency first,
  // which squashed the field in place and — because a sine has no speed at
  // its turning points — visibly stalled twice a cycle. Aiden's words were
  // "at some point it stops then starts again", which is exactly what a
  // sine's turning point looks like. A constant drift never stops.
  const flow = document.querySelector('#ripple feOffset');

  const frame = (t) => {
    requestAnimationFrame(frame);
    if (motion.still) {
      if (!rested) { gy = -999; rest(); rested = true; }
      return;
    }
    rested = false;
    if (n++ % 2) return;
    if (flow) {
      const b = (t - t0) / 1000;
      // Irrational-ish ratio so the two axes never come back into step and
      // the field never repeats a frame you have already seen.
      flow.setAttribute('dx', (b * 14).toFixed(1));
      flow.setAttribute('dy', (b * -9.4).toFixed(1));
    }
    // The hand is eased, so a flick of the mouse does not snap the sea.
    gx += (hx - gx) * 0.10;
    gy += (hy - gy) * 0.10;

    const s = (t - t0) / 1000;
    band('a', 30 + 16 * Math.sin(s / 5.1),  60 + 18 * Math.sin(s / 2.4),      82, 14, 0.55, 0.95);
    band('b', 66 + 14 * Math.cos(s / 6.1),  74 + 16 * Math.sin(s / 3.2 + 2),  96, 11, 0.45, 1.10);
    band('c', 40 + 15 * Math.sin(s / 4.4 + 1), 88 + 13 * Math.cos(s / 2.8 + 1), 72, 16, 0.50, 0.85);
  };
  requestAnimationFrame(frame);
})();

// ---- The hub answers the hand ---------------------------------------------
// Reaching for a door lifts the room behind it, and the letters of his name
// part as the hand passes under them.
//
// There was a lamp here too, following the pointer — the ground showed its
// grain where it fell, the name glowed, a door's edge caught it. Aiden took it
// out on 2027-01-01: "the moving light is stupid and distracting." The board
// keeps one standing light instead, painted into the ground in styles.css, so
// it needs no script, never moves, and reaches every page rather than the hub
// alone.
//
// Three gates, all of them hard: a script, a fine pointer, and a reader who has
// not asked for less motion. Nothing here is written into the page, so a phone
// downloads none of it, a no-script reader gets the page untouched, and there
// is nothing left at opacity 0 for anyone to find. The peek's picture is not
// requested until a pointer or a focus ring actually arrives.
(() => {
  const stage = document.querySelector('.front');
  if (!stage) return;                       // the hub only; a room is for reading
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const doors = [...stage.querySelectorAll('.door')];
  const chars = [...stage.querySelectorAll('.front-name .ch')];

  // The peek. One element, reused by whichever door is being reached for — and
  // built only where there is something to show. The 404 draws the same three
  // doors but asks for no pictures (it is served at paths that never existed,
  // so a relative one would point at a folder nobody has visited), and an <img>
  // standing ready with no src is simply a broken image.
  const peekable = doors.some((d) => d.dataset.peek);
  let peek = null, shot = null;
  if (peekable) {
    peek = document.createElement('div');
    peek.className = 'peek';
    shot = document.createElement('img');
    shot.decoding = 'async';
    peek.append(shot);
    stage.append(peek);
  }

  let open = null;
  const place = () => {
    if (!open || !peek) return;
    const d = open.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    peek.style.left = `${d.left - s.left + d.width / 2}px`;
    peek.style.top = `${d.top - s.top - 14}px`;
  };
  const show = (door) => {
    if (!peek || !door.dataset.peek) return;
    open = door;
    if (shot.getAttribute('src') !== door.dataset.peek) {
      shot.src = door.dataset.peek;                 // fetched on the first reach
      shot.alt = door.dataset.peekAlt || '';
    }
    place();
    peek.classList.add('is-on');
  };
  const hide = () => { peek?.classList.remove('is-on'); open = null; };

  for (const door of doors) {
    door.addEventListener('pointerenter', () => show(door));
    door.addEventListener('pointerleave', hide);
  }
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);

  // Where the hand is. It starts over the middle of the board, and nothing
  // reads it until a real pointermove arrives.
  const first = stage.getBoundingClientRect();
  let mx = first.left + first.width / 2;
  let my = first.top + Math.min(320, first.height / 3);
  let moved = false;

  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; moved = true; },
                   { passive: true });

  // A keyboard reader gets the same page, not a stripped one: the letters
  // answer where focus goes, and the peek opens for it.
  addEventListener('focusin', (e) => {
    const el = e.target.closest('.door, .cta');
    if (!el || !stage.contains(el)) return;
    const b = el.getBoundingClientRect();
    mx = b.left + b.width / 2;
    my = b.top + b.height / 2;
    if (el.classList.contains('door')) show(el);
  });
  addEventListener('focusout', (e) => { if (e.target.closest('.door')) hide(); });

  const frame = () => {
    // The letters part as the hand passes under them. This is the last thing
    // on the hub that answers the pointer: the light that used to travel with
    // it is now standing, painted into the board in styles.css.
    if (moved) {
      for (const c of chars) {
        const b = c.getBoundingClientRect();
        const dx = mx - (b.left + b.width / 2);
        const dy = my - (b.top + b.height / 2);
        const dist = Math.hypot(dx, dy);
        const lift = dist < 190 ? (1 - dist / 190) ** 2 : 0;
        c.style.transform = lift
          ? `translate3d(${(-dx / 190) * 7 * lift}px,${-14 * lift}px,0)` : '';
      }
    }

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
})();

// ---- The reveals ----------------------------------------------------------
(() => {
  const still = !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;

  document.documentElement.classList.add('js-reveal');

  const stagger = (el) => {
    el.querySelectorAll('[data-stagger] > *').forEach((child, i) => {
      child.style.setProperty('--i', String(Math.min(i, 12)));
    });
    // Plates are drawn from dozens of squares; ink them in by column so the
    // mark builds the way it would under a hand, not all at once.
    el.querySelectorAll('.plate-mark').forEach((mark) => {
      const cols = Number(getComputedStyle(mark).getPropertyValue('--cols')) || 10;
      [...mark.children].forEach((sq, i) => {
        sq.style.setProperty('--i', String((i % cols) + Math.floor(i / cols)));
      });
    });
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      stagger(entry.target);
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);   // reveal once; never flicker back out
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });

  const start = () => {
    // Panels are revealed too now that a room is one scroll rather than one
    // panel at a time — otherwise everything below the fold would play its
    // entrance to an empty seat.
    document.querySelectorAll('[data-reveal], .panels > .panel')
      .forEach((el) => observer.observe(el));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();

// ---- Back to top ----------------------------------------------------------
// The link is href="#main" so it works with no script at all. With one, it
// goes to the true top rather than to the start of <main>, leaves no #main
// behind in the URL, and hands focus to the top of the page so a keyboard
// reader arrives where the button says they will — scrolling alone would move
// the view and leave their focus a thousand pixels down the room.
(() => {
  const link = document.querySelector('[data-to-top]');
  if (!link) return;
  const main = document.getElementById('main');

  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
    if (!main) return;
    main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
  });
})();

// ---- The sea ---------------------------------------------------------------
// A fragment shader, run on the GPU, one pixel at a time. It replaces the CSS
// water when the browser gives us a WebGL context; when it does not — no
// script, no WebGL, reduced motion — styles.css keeps drawing three filtered
// gradients and nobody is shown an empty page. Both paths are real.
//
// What the shader buys over the filter it replaces: the waves ADVECT. An SVG
// displacement map pushes a finished picture around; here the picture is
// computed from the flow itself, so crests travel along the bands, and the
// pointer can put a true curl in the water rather than just leaning a band
// toward itself.
//
// No library. WebGL is in the browser; three.js and Vanta would have been
// 600KB to avoid writing fifty lines of GLSL, and this site fetches nothing
// from anyone else's server.
(() => {
  const cv = document.querySelector('canvas.sea');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false })
          || cv.getContext('experimental-webgl', { alpha: true });
  if (!gl) return;                       // the CSS water stays; nothing to do

  const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

  const FRAG = `
  precision highp float;
  uniform vec2  u_res;
  uniform float u_t;
  uniform vec2  u_hand;        // pixels, y down; off-screen until it arrives

  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // Value noise: four corners of a cell, smoothed with the classic cubic so
  // the field has no creases where cells meet.
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }

  float fbm(vec2 p){
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 4; k++){ v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  void main(){
    vec2 uv = gl_FragCoord.xy / u_res;
    float agg = u_res.x / u_res.y;
    vec2  p   = vec2(uv.x * agg, uv.y);
    float yy  = 1.0 - uv.y;                 // 0 at the top of the screen

    // The hand, in the same (x, yy) space the crests live in.
    vec2 hand = vec2((u_hand.x / u_res.x) * agg, u_hand.y / u_res.y);
    float here = u_hand.x < -1000.0 ? 0.0 : 1.0;   // off-board until it arrives
    float dh = p.x - hand.x;

    float t = u_t * 0.085;

    // Domain warp: noise fed its own output. One fbm drifts like fog; an fbm
    // sampled at coordinates another fbm is bending is what reads as liquid.
    vec2  q = vec2(fbm(p * 2.2 + t), fbm(p * 2.2 + vec2(4.7, 1.3) - t));
    float f = fbm(p * 2.6 + q * 1.5 + vec2(0.0, t * 1.7));

    // The fine ripple carried over from the SVG displacement this replaced:
    // a high frequency field scrolling at a constant rate, never a sine — a
    // sine has no speed at its turning points and visibly stalls.
    float ripple = fbm(p * 7.5 + vec2(-u_t * 0.30, u_t * 0.125)) - 0.5;

    // Two crests, counter-moving, now sweeping the whole height of the page
    // rather than the lower half. One sine, opposite signs: as one rises the
    // other falls, and they pass through each other twice a lap.
    float swell = sin(u_t * 0.44);
    float yA = 0.42 + 0.36 * swell + (f - 0.5) * 0.16 + ripple * 0.06;
    float yB = 0.70 - 0.26 * swell - (f - 0.5) * 0.16 + ripple * 0.06;

    // Each crest answers the hand ON ITS OWN. The pointer used to bend the
    // whole coordinate field before either crest was drawn, so it could not
    // help but move both at once however far apart they were. The influence
    // is measured per crest now — how near the hand is to THAT line — and
    // falls away over about a seventh of the screen. Reach for one and the
    // other does not know, unless they have drifted together.
    float nA = here * exp(-dh * dh * 2.2) * exp(-pow((hand.y - yA) * 7.0, 2.0));
    float nB = here * exp(-dh * dh * 2.2) * exp(-pow((hand.y - yB) * 7.0, 2.0));

    // A local curl, not a global swirl: the crest is drawn toward the hand
    // and made to wave about it, which is what dragging a finger through
    // water does to the one ripple you touched.
    // Gently. The hand used to haul a crest most of its own thickness out of
    // line, which on a band this size reads as the water being dragged rather
    // than disturbed — and it fought the drift it was sitting on. About a
    // third of that: enough to see the crest answer, not enough to take it
    // anywhere. The speed of the drift itself is untouched.
    float curl = sin(dh * 13.0 - u_t * 2.2);
    yA += -nA * 0.026 + curl * 0.015 * nA;
    yB += -nB * 0.026 + curl * 0.015 * nB;

    vec3  col = vec3(0.0);
    float alpha = 0.0;

    // Each crest is roughly twice as deep as it was. Thin, they read as two
    // bright lines drawn on the board; at this size they read as bodies of
    // water with a lit top. The light each carries comes down to match, or
    // twice the depth would simply be twice the glare.
    float bA = exp(-pow((yy - yA) / 0.150, 2.0));
    float bB = exp(-pow((yy - yB) / 0.135, 2.0));

    col   += vec3(0.545, 0.745, 1.000) * bA;
    col   += vec3(0.353, 0.604, 1.000) * bB;
    alpha += bA * 0.24 + bB * 0.21;

    // And the ripple again as light rather than shape, so the travel shows on
    // the crests themselves and not only in their outline.
    alpha *= 1.0 + ripple * 0.55;

    // The crests reach the top of the page now: the hard ceiling that stopped
    // them at the middle is gone, because Aiden asked for the full height.
    // What is left is a taper rather than a wall — a crest crossing the
    // headline arrives at two thirds strength, so AIDEN LEE stays chalk on a
    // board instead of chalk in fog. The lamp overhead does the rest.
    alpha *= mix(0.62, 1.0, smoothstep(0.02, 0.30, yy));
    if (alpha <= 0.002) discard;
    alpha = clamp(alpha, 0.0, 0.50);
    col /= max(col.r + col.g + col.b, 0.001) / 1.9;   // keep the hue, not the sum
    gl_FragColor = vec4(col * alpha, alpha);   // premultiplied
  }`;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;                // a driver that will not build it

  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  // One triangle big enough to cover the screen — cheaper than two, and no
  // seam down the diagonal where the halves meet.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   // premultiplied

  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uT   = gl.getUniformLocation(prog, 'u_t');
  const uHand = gl.getUniformLocation(prog, 'u_hand');

  // 60% of the device's pixels. These are soft gradients with no edge to
  // lose, so the stretch back up is invisible and it is less than half the
  // fragments to shade.
  const SCALE = 0.6;
  let w = 0, h = 0;
  const size = () => {
    const nw = Math.round(innerWidth * SCALE), nh = Math.round(innerHeight * SCALE);
    if (nw === w && nh === h) return;
    w = nw; h = nh; cv.width = w; cv.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  };
  size();
  addEventListener('resize', size);

  let hx = -9999, hy = -9999;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      hx = e.clientX * SCALE; hy = e.clientY * SCALE;
    }, { passive: true });
  }

  document.documentElement.classList.add('sea-on');
  const t0 = performance.now();
  let on = true;
  const frame = (t) => {
    requestAnimationFrame(frame);
    // Turning the motion down hands the board back to the still CSS water
    // rather than freezing a half-drawn wave on screen.
    if (motion.still) {
      if (on) { document.documentElement.classList.remove('sea-on'); on = false; }
      return;
    }
    if (!on) { document.documentElement.classList.add('sea-on'); on = true; }
    gl.uniform1f(uT, (t - t0) / 1000);
    gl.uniform2f(uHand, hx, hy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(frame);
})();
