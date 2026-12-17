// Round 2, Phase 1 proof: the Data Portraits world is actually on the page.
// Every assertion here is a rule from the direction contract in
// .impeccable/surfaces/index-html.md, made falsifiable in a real browser.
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
const page = (opts) => render(`${server.origin}/index.html`, opts);

const parseRgb = (s) => s.match(/\d+/g).slice(0, 3).map(Number);
function contrast(a, b) {
  const lum = (rgb) => {
    const [r, g, b2] = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

test('the display face is the hand-inked condensed, and it really loaded', async () => {
  const { value } = await page({
    script: `(async () => {
      await document.fonts.ready;
      const h1 = document.querySelector('h1');
      const cs = getComputedStyle(h1);
      return {
        family: cs.fontFamily,
        loaded: document.fonts.check('700 72px "Big Shoulders Display"'),
      };
    })()`,
  });
  assert.match(value.family, /Big Shoulders Display/,
    `h1 is set in ${value.family}, not the world's display face`);
  assert.ok(value.loaded, 'the display face never actually loaded — the h1 is on a fallback');
});

test('the ground is chalk, not the cream this redesign is replacing', async () => {
  const { value } = await page({
    script: `(() => {
      const cs = getComputedStyle(document.body);
      return { bg: cs.backgroundColor, fg: cs.color };
    })()`,
  });
  const bg = parseRgb(value.bg);
  // The incumbent Ledger ground was #FBFAF6 — warm, and the cluster default.
  const warmth = bg[0] - bg[2];
  assert.ok(warmth <= 3,
    `ground ${value.bg} is warm (r-b = ${warmth}); the contract commits to a cool chalk board`);
  assert.ok(contrast(bg, parseRgb(value.fg)) >= 12,
    'body text does not sit hard enough against the board for a flat two-ink plate');
});

test('the only filled thing on the page is the email action', async () => {
  const { value } = await page({
    script: `(() => {
      const filled = [...document.querySelectorAll('a, button')].filter((el) => {
        const cs = getComputedStyle(el);
        // The skip link is a utility that lives off-canvas until focused; it is
        // not part of the page's visual language.
        if (cs.position === 'absolute' || cs.position === 'fixed') return false;
        const m = cs.backgroundColor.match(/[\\d.]+/g);
        if (!m) return false;
        const a = m.length === 4 ? Number(m[3]) : 1;
        return a > 0;
      });
      return filled.map((el) => el.getAttribute('href'));
    })()`,
  });
  assert.ok(value.length >= 1, 'nothing on the page is a filled action');
  const stray = value.filter((href) => !/^mailto:/.test(href || ''));
  assert.deepEqual(stray, [],
    `these filled actions are not the email: ${stray.join(', ')}. One door only.`);
});

test('the headline and the one action are both visible at 0 seconds', async () => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { value } = await page({
      ...size,
      script: `(async () => {
        await document.fonts.ready;
        const h1 = document.querySelector('h1').getBoundingClientRect();
        const cta = document.querySelector('a[href^="mailto:"]').getBoundingClientRect();
        return { h1Bottom: h1.bottom, ctaBottom: cta.bottom, fold: innerHeight };
      })()`,
    });
    assert.ok(value.h1Bottom <= value.fold,
      `at ${size.width}px the headline runs past the fold (${value.h1Bottom} > ${value.fold})`);
    assert.ok(value.ctaBottom <= value.fold,
      `at ${size.width}px the email action is below the fold (${value.ctaBottom} > ${value.fold})`);
  }
});

test('each counted figure is drawn, and carries its own unit', async () => {
  const { value } = await page({
    script: `(() => {
      const marks = [...document.querySelectorAll('[data-figure]')];
      return marks.map((m) => ({
        figure: m.getAttribute('data-figure'),
        unit: (m.getAttribute('data-unit') || '').trim(),
        drawn: !!m.querySelector('.plate-mark'),
      }));
    })()`,
  });
  assert.equal(value.length, content.proof.length,
    `${value.length} drawn figures for ${content.proof.length} counted facts`);
  for (const m of value) {
    assert.ok(m.drawn, `figure ${m.figure} has no drawn mark — it is still just a number`);
    assert.ok(m.unit.length > 0,
      `figure ${m.figure} carries no unit label; four different units on one axis would be a lie`);
  }
  const units = new Set(value.map((m) => m.unit));
  assert.ok(units.size > 1,
    'every figure claims the same unit, which means a shared axis was implied after all');
});

test('no tracked uppercase eyebrows survived the redesign', async () => {
  const { value } = await page({
    script: `(() => {
      return [...document.querySelectorAll('body *')].filter((el) => {
        const cs = getComputedStyle(el);
        if (cs.textTransform !== 'uppercase') return false;
        if (parseFloat(cs.letterSpacing) < 0.5) return false;
        const size = parseFloat(cs.fontSize);
        const text = (el.textContent || '').trim();
        return size <= 14 && text.length > 0 && el.children.length === 0;
      }).map((el) => el.textContent.trim().slice(0, 40));
    })()`,
  });
  assert.deepEqual(value, [],
    `small tracked uppercase labels are still on the page: ${value.join(' | ')}`);
});
