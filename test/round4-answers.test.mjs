// Round 4: the site answers the hand.
//
// Aiden, 2026-12-30: more delightful, somewhat fun, not distracting — quiet
// micro-interactions that reward noticing, and no more text to read.
//
// Two things were missing and both were about touch rather than reading:
//
//   • Every control answered a pointer hovering over it and not one answered
//     the pointer going down. There was exactly one :active rule on the whole
//     site, so every click landed on something that felt painted on — and a
//     phone, which has no hover at all, got no feedback from anything.
//   • All three doors lifted their icon the same 3px. That is something that
//     happens to a door, not something the door does. Each one moves its own
//     drawing now, and because it fires on :focus-visible too, a keyboard gets
//     the same reward a pointer does — which is what these tests press.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());

// Tab 1 is the skip link; the three doors follow it in order.
const DOOR_TAB = { projects: 2, experience: 3, about: 4 };
// The hub's doors became windows onto their rooms on 2026-12-30, so the drawn
// icons — and the motion each one makes — now live on the 404, which is served
// at paths that never existed and therefore keeps asking for nothing but the
// stylesheet. The motion is the same rule; this is where it still has a door.
const ICON_PAGE = '404.html';
// The 404 carries a Home shortcut before its doors, so its walk is one longer.
const ICON_TAB = { projects: 3, experience: 4, about: 5 };

/** Every transform on the focused door's icon parts, in document order.
    `fill` is read from the foot where there is one: a door with a window keeps
    its picture uncovered and fills the strip the words sit on instead. */
const ICON_PARTS = `(() => {
  const door = document.activeElement;
  if (!door || !door.classList.contains('door')) return { wrong: door?.className };
  const filled = door.querySelector('.door-foot') ?? door;
  return {
    door: door.dataset.door,
    parts: [...door.querySelectorAll('.door-icon svg > *')]
      .map((el) => ({ tag: el.tagName, t: getComputedStyle(el).transform })),
    note: getComputedStyle(door.querySelector('.door-note')).color,
    fill: getComputedStyle(filled).backgroundColor,
  };
})()`;

const moved = (t) => t !== 'none' && t !== '';

const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
const lum = (c) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const over = (fg, bg) => {
  const a = Number(fg.match(/[\d.]+/g)?.[3] ?? 1);
  return rgb(fg).map((c, i) => c * a + bg[i] * (1 - a));
};

test('each door moves its own drawing, and no two move the same way', async () => {
  const seen = {};
  for (const [name, tab] of Object.entries(ICON_TAB)) {
    const { value } = await render(`${server.origin}/${ICON_PAGE}`, {
      tab,
      script: `(async () => {
        await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 420));   // let the move finish
        return ${ICON_PARTS};
      })()`,
    });

    assert.ok(!value.wrong, `tab ${tab} landed on “${value.wrong}”, not a door`);
    assert.equal(value.door, name, `tab ${tab} focused ${value.door}, not ${name}`);

    const movedParts = value.parts.filter((p) => moved(p.t));
    assert.ok(movedParts.length > 0,
      `the ${name} door's icon does nothing when it has focus`);
    // Not the whole icon shifted as one block. Projects moves both its sheets,
    // but in opposite directions, so "all of them moved" is not the test — the
    // test is whether they all moved the SAME way, which is the old lift.
    const allMove = movedParts.length === value.parts.length;
    const oneWay = new Set(movedParts.map((p) => p.t)).size === 1;
    assert.ok(!(allMove && oneWay),
      `every part of the ${name} icon moves together and identically — `
      + 'that is the old uniform lift wearing a new selector');

    seen[name] = movedParts.map((p) => `${p.tag}:${p.t}`).join(' | ');
  }

  const signatures = Object.values(seen);
  assert.equal(new Set(signatures).size, signatures.length,
    `two doors move identically:\n  ${Object.entries(seen).map(([k, v]) => `${k} → ${v}`).join('\n  ')}`);
});

test('a door that has focus is as readable as one under a pointer', async () => {
  // The fill, the label underline and the note all used to be :hover only, so
  // a keyboard reader got a blue door with a note the same colour as the fill.
  for (const [name, tab] of Object.entries(DOOR_TAB)) {
    const { value } = await render(`${server.origin}/index.html`, {
      tab,
      script: `(async () => {
        document.querySelector('.intro')?.remove();
        document.documentElement.classList.remove('js-intro');
        await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 300));
        return ${ICON_PARTS};
      })()`,
    });
    const fill = rgb(value.fill);
    assert.ok(lum(fill) > 0.15,
      `the ${name} door does not fill when it has focus (it is ${value.fill})`);
    const ratio = contrast(over(value.note, fill), fill);
    assert.ok(ratio >= 4.5,
      `on the focused ${name} door the note is ${ratio.toFixed(2)}:1 against the fill, under AA`);
  }
});

test('every control answers the pointer going down, not just hovering', async () => {
  // A phone has no hover, so :active is the only feedback it ever gets.
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(() => {
      const rules = [];
      for (const sheet of document.styleSheets) {
        for (const rule of sheet.cssRules ?? []) {
          if (rule.selectorText && rule.selectorText.includes(':active')) {
            rules.push({ sel: rule.selectorText, t: rule.style.transform });
          }
        }
      }
      const controls = [...document.querySelectorAll('a[href], button')]
        .filter((el) => !el.classList.contains('skip'))
        .map((el) => el.className.split(' ')[0] || el.tagName);
      return { rules, controls: [...new Set(controls)] };
    })()`,
  });

  const pressed = value.rules.filter((r) => r.t && r.t !== 'none');
  assert.ok(pressed.length > 0, 'nothing on the page presses');

  // Every kind of control the room actually renders must be covered by one of
  // the press rules, or some of them still feel painted on.
  const covered = (cls) => pressed.some((r) => r.sel.includes(`.${cls}`));
  for (const cls of value.controls) {
    assert.ok(covered(cls),
      `“${cls}” is a control on this page and nothing happens when it is pressed`);
  }
});

test('a reader who asked for less motion gets the fill and none of the movement', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    tab: 2,
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => {
      document.querySelector('.intro')?.remove();
      document.documentElement.classList.remove('js-intro');
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));
      const base = ${ICON_PARTS};
      return { ...base, running: document.getAnimations().length };
    })()`,
  });

  assert.equal(value.door, 'projects', 'the focus walk did not reach the first door');
  for (const p of value.parts) {
    assert.ok(!moved(p.t),
      `under reduced motion the ${p.tag} still moves (${p.t})`);
  }
  // The thing that says "this is a door" must survive: only the movement goes.
  assert.ok(lum(rgb(value.fill)) > 0.15,
    'under reduced motion the focused door stopped filling as well as moving');
  assert.equal(value.running, 0, 'something is still animating under reduced motion');
});

// ---- A door is a window onto its room -------------------------------------

test('every door on the hub shows a picture of the room behind it', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((i) => !i.complete)
        .map((i) => i.decode().catch(() => {})));
      return [...document.querySelectorAll('.door')].map((d) => {
        const img = d.querySelector('.door-shot');
        const foot = d.querySelector('.door-foot');
        const w = d.querySelector('.door-window');
        return {
          door: d.dataset.door,
          src: img?.getAttribute('src') ?? null,
          alt: img?.getAttribute('alt') ?? null,
          loaded: img ? img.naturalWidth > 0 : false,
          natural: img ? [img.naturalWidth, img.naturalHeight] : null,
          // The words must never be read off the photograph.
          overlaps: !!(img && foot)
            && w.getBoundingClientRect().bottom > foot.getBoundingClientRect().top + 1,
          sized: img ? [img.getAttribute('width'), img.getAttribute('height')] : null,
        };
      });
    })()`,
  });

  assert.equal(value.length, 3, `${value.length} doors on the hub`);
  const alts = new Set();
  for (const d of value) {
    assert.ok(d.src, `the ${d.door} door shows no picture of its room`);
    assert.ok(d.loaded,
      `the ${d.door} door's picture (${d.src}) never loaded — the crop is missing or broken`);
    assert.deepEqual(d.natural, [424, 220],
      `${d.src} is ${d.natural?.join('x')}, not the shipped crop size`);
    assert.ok(d.sized[0] && d.sized[1],
      `${d.src} has no width/height on the tag, so the row jumps while it loads`);
    assert.ok(d.alt && d.alt.length > 20,
      `${d.src} has no real alt text — a screen reader gets nothing from the window`);
    assert.ok(!d.overlaps,
      `on the ${d.door} door the label sits over the photograph`);
    alts.add(d.alt);
  }
  assert.equal(alts.size, 3, 'two doors describe the same picture');
});

test('the windows are small enough that a hub which had no pictures can carry three', async () => {
  const { readFile } = await import('node:fs/promises');
  const { content } = await import('../content.js');
  let total = 0;
  for (const door of content.home.doors) {
    if (!door.shot) continue;
    const bytes = (await readFile(join(ROOT, door.shot.src))).byteLength;
    total += bytes;
    assert.ok(bytes < 24_000,
      `${door.shot.src} is ${(bytes / 1024).toFixed(1)} KB — too heavy for a door`);
  }
  assert.ok(total < 48_000,
    `the three windows come to ${(total / 1024).toFixed(1)} KB on the one page that `
    + 'has to land in four seconds');
});

test('the 404 keeps its drawn doors, because it cannot count on reaching assets', async () => {
  // GitHub Pages serves the 404 body at any path that never existed, so every
  // relative URL on it is relative to a folder nobody has ever visited.
  const { value } = await render(`${server.origin}/${ICON_PAGE}`, {
    script: `(() => [...document.querySelectorAll('.door')].map((d) => ({
      door: d.dataset.door,
      icon: !!d.querySelector('.door-icon svg'),
      shot: !!d.querySelector('.door-shot'),
      href: d.getAttribute('href'),
    })))()`,
  });
  assert.equal(value.length, 3, 'the 404 lost its doors');
  for (const d of value) {
    assert.ok(d.icon, `the 404's ${d.door} door has no drawing to fall back on`);
    assert.ok(!d.shot, `the 404's ${d.door} door asks for a picture by a path it cannot resolve`);
    assert.ok(d.href.startsWith('/'), `the 404's ${d.door} door links to ${d.href}, not the root`);
  }
});
