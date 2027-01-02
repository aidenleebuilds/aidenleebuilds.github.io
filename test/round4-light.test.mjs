// Round 4: the light on the board, and what still answers the hand.
//
// The light was a lamp that followed the pointer, picked off a live prototype
// on 2026-12-30. Aiden took it out on 2027-01-01 — "the moving light is stupid
// and distracting" — and kept the standing light the rooms had instead: one
// gradient painted into the body in styles.css, pinned to the screen, on every
// page. So the light is now a thing these tests read off the stylesheet rather
// than watch, and it must be there for everyone, including the readers the
// lamp was always withheld from.
//
// What still answers the hand, and is still gated three ways (a script, a fine
// pointer, and a reader who has not asked for less motion):
//
//   • a faint glow follows the hand on every page, painted into the board's
//     own background rather than by an element — added 2027-01-01, after the
//     ruling came out and Aiden asked for something interactive that the
//     round 3 lamp had been too loud to be,
//   • reaching for a door lifts the room behind it, pinned above that door,
//   • the letters of his name part as the hand passes under them.
//
// None of that is written into the page, so what these tests mostly check is
// that the page is untouched without it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFile } from 'node:fs/promises';

import { content } from '../content.js';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());

const SETTLE = `
  document.querySelector('.intro')?.remove();
  document.documentElement.classList.remove('js-intro');
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 900));`;

/** Put a pointer at a page position and let the light catch up. */
const POINT = (x, y) => `
  dispatchEvent(new PointerEvent('pointermove', { clientX: ${x}, clientY: ${y} }));
  await new Promise((r) => setTimeout(r, 700));`;

// ---- The name is split in the markup, not by script ------------------------

test('the name is still the name — letters, not new words', async () => {
  // The letters have to be in the HTML: this site is held to a test saying
  // script adds no words, and letters spliced in by script read as new ones
  // against the no-script copy.
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  assert.ok(html.includes('class="ch"'),
    'the no-script page has no letters, so script must be splitting them');

  const { value } = await render(`${server.origin}/index.html`, {
    script: `(() => {
      const n = document.querySelector('.front-name');
      return { text: n.textContent, chars: n.querySelectorAll('.ch').length,
               gaps: n.querySelectorAll('.ch-gap').length };
    })()`,
  });
  assert.equal(value.text, content.home.name,
    `the name reads “${value.text}” once the letters are split`);
  assert.equal(value.chars, content.home.name.replace(/ /g, '').length,
    'a letter is missing or doubled');
  assert.equal(value.gaps, 1,
    'the space between his names is not a gap of its own, so the words can run together');
});

// ---- The light ------------------------------------------------------------

test('the board is lit on every page, and the light stays put', async () => {
  for (const page of ['index.html', 'projects.html', 'experience.html', 'about.html']) {
    const { value } = await render(`${server.origin}/${page}`, {
      script: `(async () => { ${SETTLE}
        const cs = getComputedStyle(document.body);
        const water = getComputedStyle(document.body, '::before');
        const foot = getComputedStyle(document.body, '::after');
        return { image: cs.backgroundImage, attach: cs.backgroundAttachment,
                 water: water.backgroundImage, filter: water.filter,
                 waterZ: water.zIndex, footZ: foot.zIndex,
                 foot: foot.backgroundImage };
      })()`,
    });
    // The board itself carries the lamp and the tooth. The water is a layer
    // of its own so it can be filtered without rippling the words, and the
    // fall to black is a third so it can sit ON TOP of the water.
    assert.equal(value.image.split('radial-gradient').length - 1, 1,
      `${page} has lost the lamp overhead`);
    assert.equal(value.image.split('svg+xml').length - 1, 1,
      `${page} lost the grain, so its ground is a flat colour again`);
    const attach = value.attach.split(',').map((a) => a.trim());
    // The lamp belongs to the room and holds still; the tooth belongs to the
    // board and travels with the page.
    assert.deepEqual(attach, ['fixed', 'scroll'],
      `${page} has its light and its board the wrong way round: ${value.attach}`);

    assert.equal(value.water.split('radial-gradient').length - 1, 3,
      `${page} is not carrying all three waves`);
    assert.match(value.filter, /#ripple/,
      `${page} draws its water flat — the displacement filter is not on it`);
    // Both sit behind every word, and the foot paints over the water.
    assert.equal(value.waterZ, '-1', `${page} puts the water in front of its words`);
    assert.equal(value.footZ, '-1', `${page} puts the black foot in front of its words`);
    assert.equal(value.foot.split('linear-gradient').length - 1, 1,
      `${page} does not fall to black at its foot`);
  }
});

test('the light never interpolates through black', async () => {
  // `transparent` is transparent BLACK. A gradient running into it darkens as
  // it fades and lays a band across the page exactly where the light should be
  // dying out — which is what the first cut of this did, under the picks bar.
  const css = await readFile(join(ROOT, 'styles.css'), 'utf8');
  // Comments first: every one of these rules explains in prose that it does
  // NOT use the transparent keyword, and a check that reads the prose finds
  // the word and fails the rule it is praising.
  const code = (block) => block.replace(/\/\*[\s\S]*?\*\//g, '');
  // Every gradient on the board, wherever it now lives: the lamp on the body,
  // the three waves on ::before, the fall to black on ::after.
  for (const [what, block] of [
    ['the lamp', css.slice(css.indexOf('\nbody {'), css.indexOf('\nimg {'))],
    ['the water', css.slice(css.indexOf('body::before {'), css.indexOf('body::after {'))],
    ['the foot', css.slice(css.indexOf('body::after {'), css.indexOf('.fx {'))],
  ]) {
    const stops = code(block).match(/(radial|linear)-gradient\([\s\S]*/)?.[0] ?? '';
    assert.ok(stops.length > 0, `${what} carries no gradient to check`);
    assert.ok(!/\btransparent\b/.test(stops),
      `${what} fades into \`transparent\`, so it fades through black`);
  }
});

test('the hand pulls the nearest wave out of shape, and leaves the others', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const g = (k) => getComputedStyle(document.documentElement)
        .getPropertyValue('--w' + k).trim();
      await new Promise((r) => setTimeout(r, 600));
      const rest = { h: parseFloat(g('a-h')), w: parseFloat(g('a-w')) };
      const cRest = parseFloat(g('c-h'));
      // put the hand on band A, far from band C
      const y = parseFloat(g('a-y'));
      dispatchEvent(new PointerEvent('pointermove',
        { clientX: Math.round(innerWidth * 0.86), clientY: Math.round(y / 100 * innerHeight) }));
      await new Promise((r) => setTimeout(r, 900));
      return { rest, cRest,
               h: parseFloat(g('a-h')), w: parseFloat(g('a-w')),
               x: parseFloat(g('a-x')),
               field: document.querySelectorAll('.lamp-field, .lamp-dust').length,
               glow: getComputedStyle(document.documentElement)
                 .getPropertyValue('--glow-x').trim() };
    })()`,
  });
  assert.ok(value.h > value.rest.h * 1.3,
    `the band under the hand is ${value.h}%, barely up from ${value.rest.h}%`);
  assert.ok(value.w < value.rest.w,
    'the band heaped up without giving back any width');
  assert.ok(value.x > 45, `the band did not lean toward the hand (x ${value.x}%)`);
  assert.equal(value.field, 0, 'the round 3 lamp was built again');
  assert.equal(value.glow, '', 'the glow under the pointer is back as well as the pull');
});

// ---- The peek -------------------------------------------------------------

test('reaching for a door lifts the room behind it, pinned to that door', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const doors = [...document.querySelectorAll('.door')];
      const out = [];
      for (const door of doors) {
        door.dispatchEvent(new PointerEvent('pointerenter'));
        await new Promise((r) => setTimeout(r, 420));
        const peek = document.querySelector('.peek');
        const img = peek.querySelector('img');
        const p = peek.getBoundingClientRect(), d = door.getBoundingClientRect();
        out.push({
          id: door.dataset.door,
          on: peek.classList.contains('is-on'),
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt'),
          loaded: img.naturalWidth,
          // pinned: centred over its own door, and sitting above it
          offCentre: Math.round(Math.abs((p.left + p.width / 2) - (d.left + d.width / 2))),
          above: Math.round(d.top - p.bottom),
        });
        door.dispatchEvent(new PointerEvent('pointerleave'));
        await new Promise((r) => setTimeout(r, 260));
        out[out.length - 1].offAfter = document.querySelector('.peek')
          .classList.contains('is-on');
      }
      return out;
    })()`,
  });

  assert.equal(value.length, 3, `${value.length} doors`);
  const srcs = new Set();
  for (const p of value) {
    const door = content.home.doors.find((d) => d.id === p.id);
    assert.ok(p.on, `reaching for ${p.id} showed nothing`);
    assert.equal(p.src, door.shot.src, `${p.id} showed ${p.src}`);
    assert.equal(p.alt, door.shot.alt, `${p.id}'s picture has the wrong words for a screen reader`);
    assert.ok(p.loaded > 0, `${p.src} never loaded — the crop is missing or not really webp`);
    assert.ok(p.offCentre <= 2,
      `${p.id}'s peek sits ${p.offCentre}px off its own door, so it is not pinned`);
    assert.ok(p.above >= 0 && p.above < 40,
      `${p.id}'s peek sits ${p.above}px from the door it belongs to`);
    assert.ok(!p.offAfter, `${p.id}'s peek stayed up after the pointer left`);
    srcs.add(p.src);
  }
  assert.equal(srcs.size, 3, 'two doors show the same picture');
});

test('no picture is fetched until somebody actually reaches for a door', async () => {
  // The hub carried no images at all before this. It still carries none on
  // arrival: the crops are named in an attribute and asked for on the reach.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const img = document.querySelector('.peek img');
      return { before: img ? img.getAttribute('src') : 'no peek built',
               inMarkup: document.documentElement.outerHTML.includes('peek-projects.webp'),
               declared: [...document.querySelectorAll('.door')]
                 .filter((d) => d.dataset.peek).length };
    })()`,
  });
  assert.equal(value.before, null, `a picture was already requested: ${value.before}`);
  assert.equal(value.declared, 3, 'the doors do not name their pictures');
  assert.ok(value.inMarkup, 'the paths are not in the page, so nothing could ever load them');
});

test('the crops stay small enough for a page that is meant to land in four seconds', async () => {
  const { readFile } = await import('node:fs/promises');
  let total = 0;
  for (const door of content.home.doors) {
    const bytes = (await readFile(join(ROOT, door.shot.src))).byteLength;
    total += bytes;
    // RIFF....WEBP — a png renamed .webp would be served as the wrong type
    const head = (await readFile(join(ROOT, door.shot.src))).subarray(8, 12).toString();
    assert.equal(head, 'WEBP', `${door.shot.src} is not really a webp (${head})`);
    assert.ok(bytes < 30_000, `${door.shot.src} is ${(bytes / 1024).toFixed(1)} KB`);
  }
  assert.ok(total < 60_000, `the three crops come to ${(total / 1024).toFixed(1)} KB`);
});

// ---- Who does not get it --------------------------------------------------

test('a reader who asked for less motion keeps the light and loses the motion', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => { ${SETTLE}
      const name = document.querySelector('.front-name').getBoundingClientRect();
      ${POINT('name.left + name.width / 2', 'name.top + name.height / 2')}
      return {
        field: !!document.querySelector('.lamp-field'),
        litBoard: getComputedStyle(document.body).backgroundImage.includes('radial-gradient'),
        waveH: getComputedStyle(document.documentElement).getPropertyValue('--wa-h').trim(),
        peek: !!document.querySelector('.peek'),
        moved: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => c.style.transform).length,
        lit: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => Number(c.style.getPropertyValue('--lit') || 0) > 0).length,
        running: document.getAnimations().length,
      };
    })()`,
  });
  assert.ok(!value.field, 'the moving light was built for a reader who asked for less motion');
  // The standing light does not move, so withholding it would only take the
  // board away from them and give nothing back.
  assert.ok(value.litBoard, 'a reader who asked for less motion got an unlit board');
  assert.equal(value.waveH, '', 'the waves are running under reduced motion');
  assert.ok(!value.peek, 'the peek was built for a reader who asked for less motion');
  assert.equal(value.moved, 0, 'the letters still move under reduced motion');
  assert.equal(value.lit, 0, 'the letters still light under reduced motion');
  assert.equal(value.running, 0, 'something is still animating under reduced motion');
});

test('with no script the hub is exactly the page it was', async () => {
  const { html, value } = await render(`${server.origin}/index.html?nojs=1`, {
    js: false,
    script: `(() => ({
      field: document.querySelectorAll('.lamp-field, .lamp-dust').length,
      peek: document.querySelectorAll('.peek').length,
      images: document.querySelectorAll('img').length,
      doors: document.querySelectorAll('.door').length,
    }))()`,
  });
  assert.equal(value.field, 0, 'the light is written into the page rather than built');
  assert.equal(value.peek, 0, 'the peek is written into the page rather than built');
  assert.equal(value.images, 0, 'the hub downloads a picture for a reader who cannot see it move');
  assert.equal(value.doors, 3, 'the doors went missing without a script');
  assert.ok(!html.includes('lamp-field'), 'the light leaves markup behind in the page');
});

test('the 404 draws the same doors and asks for no pictures', async () => {
  // It is served at any path that never existed, so a relative picture URL on
  // it points at a folder nobody has visited.
  const { value } = await render(`${server.origin}/404.html`, {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 600));
      return { doors: document.querySelectorAll('.door').length,
               declared: [...document.querySelectorAll('.door')].filter((d) => d.dataset.peek).length,
               peek: document.querySelectorAll('.peek').length,
               broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).length };
    })()`,
  });
  assert.equal(value.doors, 3, 'the 404 lost its doors');
  assert.equal(value.declared, 0, 'the 404 names pictures it cannot resolve');
  assert.equal(value.peek, 0, 'the 404 built a peek with nothing to put in it');
  assert.equal(value.broken, 0, 'the 404 has a broken image');
});

test('the light lies behind what it lights, and reaches the whole board', async () => {
  // It shipped painting over the type: a positioned layer paints above the
  // in-flow content beside it, so the grain and the glow lay on his name and
  // the chalk went foggy grey exactly where the light was meant to make it
  // shine. Painted into the body's own ground there is no layer to get the
  // order wrong — but the raised boxes stay positioned, because the peek is
  // still absolutely positioned against them.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const raised = ['.front-wrap', '.closer', '.reach'].map((sel) => {
        const s = getComputedStyle(document.querySelector(sel));
        return { sel, pos: s.position };
      });
      // The light is the ground, so it is behind every word on the page by
      // construction. What has to be true is that it covers the screen: body
      // is the flex column that owns the whole viewport.
      const b = document.body.getBoundingClientRect();
      return { raised, covers: b.height >= innerHeight - 1 && b.width >= innerWidth - 1,
               layers: getComputedStyle(document.body, '::before')
                 .backgroundImage.split('radial-gradient').length - 1 };
    })()`,
  });
  assert.ok(value.covers, 'the board does not cover the screen, so the light cannot');
  assert.equal(value.layers, 3, 'the water is not carrying all three waves');
  for (const r of value.raised) {
    assert.equal(r.pos, 'relative', `${r.sel} stopped being positioned`);
  }
});

test('a phone gets none of it, and downloads none of it', async () => {
  // The guard is `(hover: hover) and (pointer: fine)`, which is not something
  // the emulated-media call can override — a narrow window still reports a
  // mouse. This needs real touch emulation, so the harness takes `touch`.
  const { value } = await render(`${server.origin}/index.html`, {
    width: 390, height: 844, touch: true,
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 1500));
      return {
        hoverFine: matchMedia('(hover: hover) and (pointer: fine)').matches,
        light: document.querySelectorAll('.lamp-field, .lamp-dust').length,
        peek: document.querySelectorAll('.peek').length,
        images: document.querySelectorAll('img').length,
        lit: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => Number(c.style.getPropertyValue('--lit') || 0) > 0).length,
        doors: document.querySelectorAll('.door').length,
        lampX: getComputedStyle(document.documentElement).getPropertyValue('--lamp-x'),

      };
    })()`,
  });

  assert.equal(value.hoverFine, false, 'the emulated phone still reports a mouse');
  assert.equal(value.light, 0, 'a phone built the light it can never use');
  assert.equal(value.peek, 0, 'a phone built the peek it can never open');
  assert.equal(value.images, 0,
    'a phone is downloading a picture for an effect it will never see');
  assert.equal(value.lit, 0, 'the letters are lit on a phone');
  assert.equal(value.lampX, '', 'a phone is running the light loop');

  assert.equal(value.doors, 3, 'the phone lost its doors');
});


// ---- Turning the motion down ------------------------------------------------

test('the button turns the motion down, on every page, and remembers', async () => {
  for (const page of ['index.html', 'projects.html']) {
    const { value } = await render(`${server.origin}/${page}`, {
      script: `(async () => { ${SETTLE}
        const root = document.documentElement;
        const read = () => getComputedStyle(root).getPropertyValue('--wa-x').trim();
        const before = read();
        await new Promise((r) => setTimeout(r, 1500));
        const drifting = read() !== before;

        const b = document.querySelector('.motion-toggle');
        const pos = b && getComputedStyle(b).position;
        const box = b && b.getBoundingClientRect();
        b.click();
        await new Promise((r) => setTimeout(r, 400));
        const a = read();
        await new Promise((r) => setTimeout(r, 900));

        return { drifting, pos, still: a === read(),
                 marked: root.classList.contains('reduce-motion'),
                 pressed: b.getAttribute('aria-pressed'),
                 named: !!b.getAttribute('aria-label'),
                 tall: box.height, stored: localStorage.getItem('aiden:reduce-motion'),
                 // it has to clear the shortcut that already lives in that corner
                 clear: [...document.querySelectorAll('.float')].every((f) => {
                   const r2 = f.getBoundingClientRect();
                   return box.right < r2.left || box.left > r2.right
                       || box.bottom < r2.top || box.top > r2.bottom;
                 }) };
      })()`,
    });
    assert.ok(value.drifting, `${page}: the blue never moved`);
    assert.equal(value.pos, 'fixed', `${page}: the button does not follow the reader down`);
    assert.ok(value.tall >= 44, `${page}: the button is ${value.tall}px tall`);
    assert.ok(value.clear, `${page}: the button is sitting on one of the shortcuts`);
    assert.ok(value.still, `${page}: the blue kept moving after the motion was turned down`);
    assert.ok(value.marked, `${page}: pressing it did not mark the page`);
    assert.equal(value.pressed, 'true', `${page}: the button does not say it is on`);
    assert.ok(value.named, `${page}: the button has no accessible name`);
    assert.equal(value.stored, '1', `${page}: the choice was not remembered`);
  }
});

test('a reader whose system already asked for stillness is not offered the button', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => { ${SETTLE}
      const b = document.querySelector('.motion-toggle');
      return { offered: !!b && !b.hidden,
               wa: getComputedStyle(document.documentElement)
                 .getPropertyValue('--wa-x').trim(),
               running: document.getAnimations().length };
    })()`,
  });
  // The button ships in the markup on every page — that is how its words stay
  // out of script. What must be true here is that it is never revealed.
  assert.equal(value.offered, false, 'a reader who already asked is asked again');
  assert.equal(value.wa, '', 'the swells are running under reduced motion');
  assert.equal(value.running, 0, 'something is still animating under reduced motion');
});


test('the waves rest when the motion goes down, rather than freezing mid-pull', async () => {
  // The glow this replaced used to freeze at its last coordinates, which left
  // a lit patch sitting in the middle of a still page — broken-looking rather
  // than off. A band stopped mid-heap would be the same mistake.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const g = (k) => parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--w' + k));
      const y = g('a-y');
      dispatchEvent(new PointerEvent('pointermove',
        { clientX: Math.round(innerWidth * 0.86), clientY: Math.round(y / 100 * innerHeight) }));
      await new Promise((r) => setTimeout(r, 900));
      const pulled = { h: g('a-h'), x: g('a-x') };
      document.querySelector('.motion-toggle').click();
      await new Promise((r) => setTimeout(r, 500));
      return { pulled, h: g('a-h'), x: g('a-x'), y: g('a-y') };
    })()`,
  });
  assert.ok(value.pulled.h > 18, 'the band was never pulled, so this proves nothing');
  assert.equal(value.h, 14, `the band stayed heaped at ${value.h}% after the motion went down`);
  assert.equal(value.x, 30, `the band stayed leaning at ${value.x}%`);
  assert.equal(value.y, 60, `the band stopped at ${value.y}% rather than at rest`);
});

test('the hook opens on black, whatever colour the board is', async () => {
  // The hook inherited --board, so when the board turned blue the four words
  // arrived on a lit ground before there was anything lit for them to be on.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => {
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 200));
      const intro = document.querySelector('.intro');
      return { bg: intro && getComputedStyle(intro).backgroundColor,
               board: getComputedStyle(document.documentElement)
                 .getPropertyValue('--board').trim() };
    })()`,
  });
  const [r, g, b] = value.bg.match(/\d+/g).slice(0, 3).map(Number);
  assert.ok(r + g + b < 60, `the hook opens on ${value.bg}, which is not black`);
  assert.notEqual(value.board, '#0A0B0D', 'the board is black, so this proves nothing');
});

// ---- The sea ----------------------------------------------------------------

test('the sea is in the markup on every page, and behind every word', async () => {
  for (const page of ['index.html', 'projects.html', 'experience.html', 'about.html']) {
    const { html, value } = await render(`${server.origin}/${page}`, {
      script: `(() => {
        const cv = document.querySelector('canvas.sea');
        const cs = cv && getComputedStyle(cv);
        return { there: !!cv, z: cs && cs.zIndex, pos: cs && cs.position,
                 hidden: cv && cv.getAttribute('aria-hidden'),
                 events: cs && cs.pointerEvents };
      })()`,
    });
    assert.ok(value.there, `${page} has no canvas for the sea`);
    assert.equal(value.z, '-1', `${page} puts the sea in front of its words`);
    assert.equal(value.pos, 'fixed', `${page} lets the sea scroll away`);
    assert.equal(value.hidden, 'true', `${page} offers the sea to a screen reader`);
    assert.equal(value.events, 'none', `${page} lets the sea swallow clicks`);
    assert.ok(html.includes('canvas class="sea"'),
      `${page} builds the sea with script rather than shipping it`);
  }
});

test('without WebGL the CSS water draws instead, and nothing is blank', async () => {
  // This is the path most of these tests run on: headless Chrome has no
  // WebGL unless CHROME_GPU=1, so the fallback is what is exercised here —
  // which is the point. A browser that cannot run the shader must still get
  // three filtered gradients rather than an empty board.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const cv = document.querySelector('canvas.sea');
      const gl = cv.getContext('webgl');
      return { gl: !!gl,
               seaOn: document.documentElement.classList.contains('sea-on'),
               canvas: getComputedStyle(cv).display,
               water: getComputedStyle(document.body, '::before').display,
               waves: getComputedStyle(document.body, '::before')
                 .backgroundImage.split('radial-gradient').length - 1 };
    })()`,
  });
  if (value.gl) {
    assert.ok(value.seaOn, 'WebGL is available and the shader did not take over');
    assert.equal(value.canvas, 'block', 'the sea is on but not drawn');
    assert.equal(value.water, 'none', 'both the shader and the CSS water are drawing');
  } else {
    assert.equal(value.seaOn, false, 'the page claims a sea it cannot draw');
    assert.equal(value.canvas, 'none', 'an empty canvas is covering the board');
    assert.equal(value.water, 'block', 'no WebGL and no CSS water — the board is bare');
    assert.equal(value.waves, 3, 'the fallback lost its waves');
  }
});

test('with no script at all the board still has its water', async () => {
  const { value } = await render(`${server.origin}/index.html?nojs=1`, {
    js: false,
    script: `(() => ({
      seaOn: document.documentElement.classList.contains('sea-on'),
      water: getComputedStyle(document.body, '::before').backgroundImage,
    }))()`,
  });
  assert.equal(value.seaOn, false, 'the sea turned itself on without a script');
  assert.equal(value.water.split('radial-gradient').length - 1, 3,
    'a reader with no script gets a board with nothing on it');
});
