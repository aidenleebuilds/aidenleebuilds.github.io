// Round 4, the rooms: the two things a reader is supposed to notice, and the
// one promise the site must not make twice.
//
//   • The Bodit bars grow. The panel's whole claim is that the number doubled,
//     and two bars already at their length say nothing about which came after
//     which. The rule for this was written when every panel sat inside a
//     [data-reveal] section; on 2026-12-26 a room stopped being one panel at a
//     time and the panels became the revealed things themselves, so the
//     selector matched nothing and the bars were painted flat for four days.
//   • A box means the thing goes somewhere. Projects carried two rows that
//     looked identical — "The three I took apart" goes nowhere, "What the
//     episodes cover" is three real episodes — so a reader who met the inert
//     row first had no reason to try the live one.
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

const ROOMS = ['projects.html', 'experience.html', 'about.html'];
/** scaleX out of a computed matrix: 'matrix(a, b, c, d, e, f)' -> a. */
const scaleX = (t) => (t === 'none' ? 1 : Number(t.match(/[-\d.]+/g)[0]));

// ---- The bars grow --------------------------------------------------------

test('the Bodit bars start at nothing and grow when the panel is reached', async () => {
  const { value } = await render(`${server.origin}/experience.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const panel = document.getElementById('bodit');
      const bars = [...panel.querySelectorAll('.mult-bar')];
      const at = () => bars.map((b) => getComputedStyle(b).transform);
      // Nothing has been scrolled to yet, so the bars must be collapsed and
      // waiting. This is the assertion that failed while the rule was orphaned:
      // the bars were simply at their full length from the first paint.
      const waiting = at();
      panel.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 1600));
      return { waiting, grown: at(), count: bars.length,
               delays: bars.map((b) => getComputedStyle(b).transitionDelay) };
    })()`,
  });

  assert.equal(value.count, 2, `the panel draws ${value.count} bars, not two`);
  for (const t of value.waiting) {
    assert.equal(scaleX(t), 0,
      'a bar is already at its full length before the panel has been reached — '
      + 'the growth rule is not matching the panel');
  }
  for (const t of value.grown) {
    assert.equal(scaleX(t), 1, 'a bar never reached its full length');
  }
  // The second bar waits for the first: the claim is that one followed the
  // other, and together they say nothing about the order.
  const [first, second] = value.delays.map((d) => parseFloat(d));
  assert.ok(second > first,
    `both bars start at ${value.delays.join(' and ')} — nothing shows which came after which`);
});

test('under reduced motion the bars are simply at their length, never collapsed', async () => {
  const { value } = await render(`${server.origin}/experience.html`, {
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => {
      await document.fonts.ready;
      const panel = document.getElementById('bodit');
      panel.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 300));
      return { bars: [...panel.querySelectorAll('.mult-bar')]
                 .map((b) => getComputedStyle(b).transform),
               running: document.getAnimations().length };
    })()`,
  });

  for (const t of value.bars) {
    assert.equal(scaleX(t), 1,
      'a reader who asked for less motion was left looking at a bar of nothing');
  }
  assert.equal(value.running, 0, 'something still animates under reduced motion');
});

// ---- A box is a promise ---------------------------------------------------

test('only a cell that goes somewhere is drawn as one, in every room', async () => {
  let seen = 0;
  for (const room of ROOMS) {
    const { value } = await render(`${server.origin}/${room}`, {
      script: `(async () => {
        await document.fonts.ready;
        const box = (el) => {
          const cs = getComputedStyle(el);
          return [cs.borderTopWidth, cs.borderRightWidth,
                  cs.borderBottomWidth, cs.borderLeftWidth]
            .every((w) => parseFloat(w) > 0);
        };
        return [...document.querySelectorAll('.trio-cell, .word')].map((el) => ({
          label: (el.querySelector('.trio-label, .word-name')?.textContent ?? '').trim(),
          goes: el.tagName === 'A' && !!el.getAttribute('href'),
          boxed: box(el),
        }));
      })()`,
    });

    // Experience draws no cells of either kind, which is fine; the count below
    // is what stops this test from quietly checking nothing at all.
    seen += value.length;
    for (const cell of value) {
      if (cell.goes) {
        assert.ok(cell.boxed,
          `${room}: “${cell.label}” is a real link and is not drawn as one`);
      } else {
        assert.ok(!cell.boxed,
          `${room}: “${cell.label}” goes nowhere but wears the box that says it does`);
      }
    }
  }
  assert.ok(seen >= 8,
    `only ${seen} cells were checked across the rooms — this test is guarding air`);
});

test('the two rows on Projects no longer look like the same thing', async () => {
  // The specific confusion this fixes: one row of three inert cells and one row
  // of three episodes, side by side down the same page, identical at rest.
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const rows = [...document.querySelectorAll('.trio-row')].map((row) => {
        const cells = [...row.querySelectorAll('.trio-cell')];
        const cs = getComputedStyle(cells[0]);
        return {
          head: row.closest('figure')?.querySelector('.trio-head')?.textContent.trim(),
          links: cells.filter((c) => c.tagName === 'A').length,
          cells: cells.length,
          border: parseFloat(cs.borderTopWidth),
        };
      });
      return rows;
    })()`,
  });

  const inert = value.filter((r) => r.links === 0);
  const live = value.filter((r) => r.links === r.cells && r.cells > 0);
  assert.ok(inert.length >= 1 && live.length >= 1,
    `expected one inert row and one row of links, got ${JSON.stringify(value)}`);
  for (const row of inert) {
    assert.equal(row.border, 0, `“${row.head}” goes nowhere and still wears a border`);
  }
  for (const row of live) {
    assert.ok(row.border > 0, `“${row.head}” is ${row.links} links drawn as nothing`);
  }
});
