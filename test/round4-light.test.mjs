// Round 4: the light on the board.
//
// Aiden picked these off a live prototype on 2026-12-30, after a run of static
// proposals that could not show what they were proposing — the whole point of
// all three is how they feel under a hand, which no screenshot carries.
//
//   • one light follows the pointer: the ground shows its grain where it falls,
//     the chalk of his name glows, and a door's edge catches it,
//   • reaching for a door lifts the room behind it, pinned above that door,
//   • the letters of his name part as the hand passes under them.
//
// All of it is gated three ways — a script, a fine pointer, and a reader who
// has not asked for less motion — and none of it is written into the page, so
// what these tests mostly check is that the page is untouched without it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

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

test('the light follows the pointer, and the chalk and the doors catch it', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const name = document.querySelector('.front-name').getBoundingClientRect();
      ${POINT('name.left + name.width / 2', 'name.top + name.height / 2')}
      const lit = [...document.querySelectorAll('.front-name .ch')]
        .map((c) => Number(c.style.getPropertyValue('--lit') || 0));
      const atName = {
        x: getComputedStyle(document.documentElement).getPropertyValue('--lamp-x'),
        lit: lit.filter((v) => v > 0.05).length,
        parted: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => c.style.transform).length,
      };
      const door = document.querySelector('.door');
      const d = door.getBoundingClientRect();
      ${POINT('d.left + d.width / 2', 'd.top + d.height / 2')}
      return { atName,
               field: !!document.querySelector('.lamp-field'),
               dust: !!document.querySelector('.lamp-dust'),
               rim: Number(door.style.getPropertyValue('--rim') || 0),
               farRim: Number(document.querySelectorAll('.door')[2]
                 .style.getPropertyValue('--rim') || 0) };
    })()`,
  });

  assert.ok(value.field && value.dust, 'the light was never built');
  assert.ok(parseFloat(value.atName.x) > 0, 'the light never moved to the pointer');
  assert.ok(value.atName.lit >= 3,
    `only ${value.atName.lit} letters caught the light with the pointer on the name`);
  assert.ok(value.atName.parted >= 1, 'no letter moved as the pointer passed under it');
  assert.ok(value.rim > 0.6,
    `the door under the pointer is lit ${value.rim}, so its edge is not catching the light`);
  assert.ok(value.rim > value.farRim,
    'the far door catches as much light as the near one');
});

test('the lamp opens on arrival and then holds', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => {
      document.querySelector('.intro')?.remove();
      document.documentElement.classList.remove('js-intro');
      const read = () => parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--lamp-r')) || 0;
      await new Promise((r) => setTimeout(r, 120));
      const early = read();
      await new Promise((r) => setTimeout(r, 1500));
      const settled = read();
      return { early, settled,
               marked: document.documentElement.classList.contains('lamp-in') };
    })()`,
  });
  assert.ok(value.early > 0 && value.early < value.settled,
    `the lamp did not open (${value.early} then ${value.settled})`);
  assert.ok(value.settled >= 400, `the lamp stopped at ${value.settled}px`);
  assert.ok(!value.marked, 'the arrival class is still on the page a second and a half later');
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

test('a reader who asked for less motion gets the page with no light at all', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => { ${SETTLE}
      const name = document.querySelector('.front-name').getBoundingClientRect();
      ${POINT('name.left + name.width / 2', 'name.top + name.height / 2')}
      return {
        field: !!document.querySelector('.lamp-field'),
        peek: !!document.querySelector('.peek'),
        moved: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => c.style.transform).length,
        lit: [...document.querySelectorAll('.front-name .ch')]
          .filter((c) => Number(c.style.getPropertyValue('--lit') || 0) > 0).length,
        running: document.getAnimations().length,
      };
    })()`,
  });
  assert.ok(!value.field, 'the light was built for a reader who asked for less motion');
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
  // shine. And clipped to <main> it cut off in a hard line above the button.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => { ${SETTLE}
      const field = document.querySelector('.lamp-field');
      const cs = getComputedStyle(field);
      const f = field.getBoundingClientRect();
      const raised = ['.front-wrap', '.closer', '.reach'].map((sel) => {
        const el = document.querySelector(sel);
        const s = getComputedStyle(el);
        return { sel, z: Number(s.zIndex), pos: s.position };
      });
      // the light must still be under the pointer when it is over the button
      const cta = document.querySelector('.cta').getBoundingClientRect();
      ${POINT('cta.left + cta.width / 2', 'cta.top + cta.height / 2')}
      const y = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--lamp-y'));
      return { position: cs.position, fieldZ: Number(cs.zIndex), raised,
               covers: f.height >= innerHeight - 1 && f.width >= innerWidth - 1,
               lampY: y, ctaMid: cta.top + cta.height / 2 };
    })()`,
  });

  assert.equal(value.position, 'fixed',
    'the light is tied to <main> again, so it dies below it');
  assert.ok(value.covers, 'the light does not cover the board');
  for (const r of value.raised) {
    assert.equal(r.pos, 'relative', `${r.sel} is not positioned, so the light paints over it`);
    assert.ok(r.z > value.fieldZ,
      `${r.sel} sits at z ${r.z} against the light at ${value.fieldZ} — the chalk is under the grain`);
  }
  assert.ok(Math.abs(value.lampY - value.ctaMid) < 60,
    `the light stopped at ${value.lampY} with the pointer at ${value.ctaMid}`);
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
