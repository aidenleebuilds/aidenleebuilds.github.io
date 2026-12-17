// Round 2, Phase 2 proof: every section arrives as you reach it — and the
// reveal is an enhancement, never a precondition for reading the page.
// A reader with JS off, or with motion turned down, must see everything.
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
const page = (opts) => render(`${server.origin}/index.html`, opts);
const nojs = (opts) => render(`${server.origin}/index.html?nojs=1`, { ...opts, js: false });

const REDUCE = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
const WELCOME = [{ name: 'prefers-reduced-motion', value: 'no-preference' }];

// Everything below the first screen that should arrive on scroll.
const SECTIONS = ['.work', '.experience', '.about', '.contact'];

test('with JS off, every section is simply there', async () => {
  const { value } = await nojs({
    script: `(() => null)()`,
  });
  // Script execution is disabled, so read the DOM instead: nothing may carry a
  // class or inline style that hides it.
  const { html } = await nojs({});
  assert.ok(!/class="[^"]*\bis-hidden\b/.test(html),
    'a section ships pre-hidden in the markup; JS off would leave it invisible');
  assert.ok(!/style="[^"]*opacity:\s*0/.test(html),
    'a section is hidden by an inline style, which JS off cannot undo');
});

test('with JS off the reveal class never lands, so nothing can hide', async () => {
  const { html } = await nojs({});
  assert.ok(!/<html[^>]*class="[^"]*js-reveal/.test(html),
    'the reveal class is baked into the markup rather than added by JS');
});

test('under reduced motion every section is visible and still', async () => {
  const { value } = await page({
    media: REDUCE,
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 120));
      return ${JSON.stringify(SECTIONS)}.map((sel) => {
        const el = document.querySelector(sel);
        const cs = getComputedStyle(el);
        return { sel, opacity: Number(cs.opacity), transform: cs.transform };
      });
    })()`,
  });
  for (const s of value) {
    assert.equal(s.opacity, 1, `${s.sel} is stranded at opacity ${s.opacity} under reduced motion`);
    assert.equal(s.transform, 'none', `${s.sel} is left offset under reduced motion`);
  }
});

test('for a reader who welcomes motion, each section waits below the fold', async () => {
  const { value } = await page({
    media: WELCOME,
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 150));
      return ${JSON.stringify(SECTIONS)}.map((sel) => {
        const el = document.querySelector(sel);
        return { sel, opacity: Number(getComputedStyle(el).opacity) };
      });
    })()`,
  });
  const waiting = value.filter((s) => s.opacity < 1);
  assert.equal(waiting.length, value.length,
    `only ${waiting.length} of ${value.length} sections wait to be scrolled to: ${JSON.stringify(value)}`);
});

test('every section arrives once it is actually reached', async () => {
  const { value } = await page({
    media: WELCOME,
    script: `(async () => {
      const out = [];
      for (const sel of ${JSON.stringify(SECTIONS)}) {
        const el = document.querySelector(sel);
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 700));
        out.push({ sel, opacity: Number(getComputedStyle(el).opacity),
                   transform: getComputedStyle(el).transform });
      }
      return out;
    })()`,
  });
  for (const s of value) {
    assert.equal(s.opacity, 1, `${s.sel} never arrived — still at opacity ${s.opacity}`);
    assert.equal(s.transform, 'none', `${s.sel} arrived but is still offset at ${s.transform}`);
  }
});

test('a revealed section stays revealed — it does not flicker back out', async () => {
  const { value } = await page({
    media: WELCOME,
    script: `(async () => {
      const el = document.querySelector('.work');
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 700));
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 400));
      return Number(getComputedStyle(el).opacity);
    })()`,
  });
  assert.equal(value, 1, 'scrolling away hid the section again; the reveal should happen once');
});

test('nothing invisible is left catching clicks', async () => {
  const { value } = await page({
    media: WELCOME,
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 150));
      return [...document.querySelectorAll('*')].filter((el) => {
        const cs = getComputedStyle(el);
        return Number(cs.opacity) === 0 && cs.pointerEvents !== 'none'
          && el.getBoundingClientRect().width > 0;
      }).map((el) => el.className || el.tagName);
    })()`,
  });
  assert.deepEqual(value, [],
    `these are invisible but still take clicks: ${value.join(', ')}`);
});
