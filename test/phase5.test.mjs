// Phase 5 proof: the polish pass. The page has to hold up for a reader who turns
// motion down, doubles their text size, holds a 390px phone, or never touches a
// mouse — and the words have to read as typeset, not typed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf } from '../content.js';
import { gate } from '../tools/gate.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());
const page = (opts) => render(`${server.origin}/index.html`, opts);

const REDUCE = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
const WELCOME = [{ name: 'prefers-reduced-motion', value: 'no-preference' }];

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
const parseRgb = (s) => s.match(/\d+/g).slice(0, 3).map(Number);

/** Does any painted box reach past the side of the screen? */
const FITS = `(() => {
  const vw = document.documentElement.clientWidth;
  const over = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.sr-only, .skip')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    if (r.right > vw + 1 || r.left < -2) {
      over.push({ sel: el.className || el.tagName,
                  text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 32),
                  left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  return { vw, scrollW: document.documentElement.scrollWidth,
           over: over.slice(0, 10), total: over.length };
})()`;

/** Every element that paints its own words, with the first real colour behind it. */
const TEXT = `(() => {
  const opaque = (bg) => {
    const parts = bg.match(/[\\d.]+/g);
    return !!parts && (parts.length < 4 || Number(parts[3]) > 0);
  };
  const bgOf = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const bg = getComputedStyle(n).backgroundColor;
      if (opaque(bg)) return bg;
    }
    return 'rgb(255, 255, 255)';
  };
  const rows = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.sr-only, .skip')) continue;
    const own = [...el.childNodes]
      .filter((n) => n.nodeType === 3 && n.textContent.trim())
      .map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    rows.push({ sel: el.className || el.tagName, text: own.replace(/\\s+/g, ' ').slice(0, 36),
                color: cs.color, bg: bgOf(el),
                size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) });
  }
  return rows;
})()`;

/* ---- Motion ------------------------------------------------------------- */

test('with motion turned down, nothing moves and nothing is left mid-entrance', async () => {
  const { value } = await page({
    media: REDUCE,
    script: `(() => {
      const hero = ['h1', '.hero-sub', '.hero-acts'].map((sel) => {
        const cs = getComputedStyle(document.querySelector(sel));
        return { sel, opacity: Number(cs.opacity), transform: cs.transform,
                 animation: cs.animationName };
      });
      return { running: document.getAnimations().length,
               scroll: getComputedStyle(document.documentElement).scrollBehavior,
               btn: getComputedStyle(document.querySelector('.btn')).transitionDuration,
               hero };
    })()`,
  });
  assert.equal(value.running, 0, 'animations still run under reduced motion');
  assert.equal(value.scroll, 'auto', 'smooth scrolling is still on under reduced motion');
  assert.equal(value.btn, '0s', 'the button still transitions under reduced motion');
  for (const h of value.hero) {
    assert.equal(h.animation, 'none', `${h.sel} still carries an animation`);
    assert.equal(h.opacity, 1, `${h.sel} is stranded at opacity ${h.opacity}`);
    assert.equal(h.transform, 'none', `${h.sel} is left offset at ${h.transform}`);
  }
});

test('the one entrance still plays for a reader who welcomes motion', async () => {
  const { value } = await page({
    media: WELCOME,
    script: `({ running: document.getAnimations().length,
                h1: getComputedStyle(document.querySelector('h1')).animationName,
                scroll: getComputedStyle(document.documentElement).scrollBehavior })`,
  });
  assert.equal(value.h1, 'hero-rise', 'the hero entrance is gone');
  assert.ok(value.running >= 3, `the hero no longer enters as one piece (${value.running} parts)`);
  assert.equal(value.scroll, 'smooth', 'nav jumps no longer glide');
});

/* ---- Size: a doubled text setting, and a small phone --------------------- */

for (const [label, width] of [['a desktop', 1440], ['a phone', 390]]) {
  test(`at 200% text the page still fits ${label}`, async () => {
    const { value } = await page({ width, fontSize: 32, script: FITS });
    assert.ok(value.scrollW <= value.vw + 1,
      `the page scrolls sideways: ${value.scrollW}px of content in ${value.vw}px`);
    assert.deepEqual(value.over, [],
      `${value.total} boxes run off the side at 200% text`);
  });
}

test('at 200% text every line of the hero is still readable in full', async () => {
  const { value } = await page({
    width: 390, fontSize: 32,
    script: `(() => {
      const h1 = document.querySelector('h1');
      const vw = document.documentElement.clientWidth;
      return { lines: [...h1.querySelectorAll('.h1-line')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), right: Math.round(r.right), vw };
      }), clipped: getComputedStyle(h1).overflow };
    })()`,
  });
  for (const line of value.lines) {
    assert.ok(line.right <= line.vw + 1,
      `"${line.text}" reaches ${line.right}px in a ${line.vw}px screen`);
  }
});

test('the whole page fits a 390px phone', async () => {
  const { value } = await page({ width: 390, script: FITS });
  assert.ok(value.scrollW <= value.vw + 1,
    `the page scrolls sideways: ${value.scrollW}px of content in ${value.vw}px`);
  assert.deepEqual(value.over, [], `${value.total} boxes run off the side of a phone`);
});

/* ---- Keyboard ----------------------------------------------------------- */

test('the first Tab lands on a skip link the reader can actually see', async () => {
  const { value } = await page({
    tab: 1,
    script: `(() => {
      const a = document.activeElement, r = a.getBoundingClientRect();
      const cs = getComputedStyle(a);
      return { cls: a.className, href: a.getAttribute('href'),
               top: Math.round(r.top), height: Math.round(r.height),
               outline: parseFloat(cs.outlineWidth), color: cs.outlineColor };
    })()`,
  });
  assert.equal(value.cls, 'skip', 'the first Tab does not reach a skip link');
  assert.equal(value.href, '#main', 'the skip link does not reach the content');
  assert.ok(value.top >= 0, `the focused skip link sits ${value.top}px off the top of the screen`);
  assert.ok(value.height >= 44, `the skip link is only ${value.height}px tall`);
  assert.ok(value.outline >= 2, 'the focused skip link shows no ring');
  assert.ok(!/transparent|rgba\(0, 0, 0, 0\)/.test(value.color),
    'the skip link’s focus ring is invisible');
});

test('every Tab stop shows a ring and none of them park behind the pinned bar', async () => {
  const focusable = 'a[href], button, [tabindex]:not([tabindex="-1"])';
  const { value: count } = await page({ script: `document.querySelectorAll('${focusable}').length` });
  assert.ok(count >= 10, `only ${count} focusable things on the page`);

  const probe = `(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    const header = document.querySelector('header');
    const hr = header.getBoundingClientRect();
    return { label: ((a.textContent || '').trim() || a.className).slice(0, 28),
             inHeader: !!a.closest('header'), isSkip: a.classList.contains('skip'),
             top: Math.round(r.top), bottom: Math.round(r.bottom),
             outline: parseFloat(cs.outlineWidth), style: cs.outlineStyle,
             color: cs.outlineColor,
             pinned: getComputedStyle(header).position === 'sticky',
             barBottom: Math.round(hr.bottom) };
  })()`;

  const { trace } = await page({ width: 1440, tab: count, probe });
  const stops = trace.filter(Boolean);
  assert.equal(stops.length, count, `only ${stops.length} of ${count} focusables took focus`);
  for (const s of stops) {
    assert.ok(s.outline >= 2 && s.style !== 'none',
      `"${s.label}" takes focus with no visible ring`);
    assert.ok(!/transparent|rgba\(0, 0, 0, 0\)/.test(s.color),
      `"${s.label}" has a transparent focus ring`);
    if (s.pinned && !s.inHeader && !s.isSkip) {
      assert.ok(s.top >= s.barBottom - 1,
        `"${s.label}" takes focus behind the pinned bar — its top is ${s.top}px, the bar ends at ${s.barBottom}px`);
    }
  }
});

test('a keyboard reader can reach the same doors a mouse reader can', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('a[href]')].map((a) => ({
      href: a.getAttribute('href'),
      label: (a.textContent || '').trim().slice(0, 30),
      tabindex: a.getAttribute('tabindex'),
      hidden: a.closest('[aria-hidden="true"]') ? true : false }))`,
  });
  const mails = value.filter((a) => a.href.startsWith('mailto:'));
  assert.ok(mails.length >= 2, 'the email is not reachable from top and bottom');
  for (const a of value) {
    assert.notEqual(a.tabindex, '-1', `"${a.label}" is taken out of the tab order`);
    assert.ok(!a.hidden, `"${a.label}" is a link inside hidden content`);
  }
});

/* ---- Contrast ----------------------------------------------------------- */

test('every word on the page clears WCAG AA against what sits behind it', async () => {
  const { value } = await page({ script: TEXT });
  assert.ok(value.length >= 20, `the text probe only found ${value.length} elements`);
  for (const row of value) {
    const ratio = contrast(parseRgb(row.color), parseRgb(row.bg));
    const large = row.size >= 24 || (row.size >= 18.66 && row.weight >= 700);
    const floor = large ? 3 : 4.5;
    assert.ok(ratio >= floor,
      `"${row.text}" (.${row.sel}) is ${ratio.toFixed(2)}:1 at ${row.size}px, needs ${floor}:1`);
  }
});

test('the page is still legible with the reader’s own colours forced', async () => {
  const { value } = await page({
    media: [{ name: 'forced-colors', value: 'active' }],
    script: `(() => {
      const cs = getComputedStyle(document.querySelector('.btn'));
      return { adjust: cs.forcedColorAdjust,
               media: matchMedia('(forced-colors: active)').matches };
    })()`,
  });
  assert.notEqual(value.adjust, 'none', 'the page overrides a forced-colours reader');
});

/* ---- The words ---------------------------------------------------------- */

/** Every human sentence in the content tree, with the path that points at it. */
function prose(node, path = '', out = []) {
  const value = typeof node === 'object' && node?.draft === true ? textOf(node) : node;
  if (typeof value === 'string') {
    if (/\s/.test(value) && !/^(https?:|mailto:|assets\/|#)/.test(value)) {
      out.push({ path, text: value });
    }
    return out;
  }
  if (Array.isArray(value)) value.forEach((v, i) => prose(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) prose(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}

test('the words are typeset, not typed', async () => {
  const lines = prose(content);
  assert.ok(lines.length >= 30, `only ${lines.length} sentences found in content.js`);
  for (const { path, text } of lines) {
    assert.ok(!text.includes("'"), `${path}: a straight apostrophe — "${text.slice(0, 40)}"`);
    assert.ok(!text.includes('"'), `${path}: a straight quote — "${text.slice(0, 40)}"`);
    assert.ok(!/ {2}/.test(text), `${path}: a double space — "${text.slice(0, 40)}"`);
    assert.ok(!/\s[-]\s/.test(text), `${path}: a hyphen doing a dash’s job — "${text.slice(0, 40)}"`);
    assert.ok(!/\s+[,.;:]/.test(text), `${path}: a space before punctuation — "${text.slice(0, 40)}"`);
    assert.ok(!/\b(\w+) \1\b/i.test(text), `${path}: a doubled word — "${text.slice(0, 40)}"`);
    assert.ok(!/\bDRAFT\b/.test(text), `${path}: still marked DRAFT`);
  }
});

test('nothing reaches the page that was never approved', async () => {
  const { ok, blocking } = gate(content);
  assert.deepEqual(blocking, [], 'the deploy gate is still blocking');
  assert.ok(ok);
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  assert.ok(!/DRAFT/.test(html), 'a DRAFT mark is still in the markup');
  assert.ok(!/lorem|ipsum|placeholder|TODO|TBD/i.test(html), 'placeholder text is still on the page');
});

test('the page introduces itself to a browser tab and a search result', async () => {
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  assert.match(html, /<html lang="en">/, 'the page does not say what language it is in');

  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title, 'there is no title');
  assert.ok(title.includes(content.meta.name), 'the tab does not carry his name');
  assert.ok(title.length <= 60, `the title is ${title.length} chars — a tab will cut it`);

  const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(desc, 'there is no description for a search result');
  assert.ok(desc.length >= 70 && desc.length <= 160,
    `the search snippet is ${desc.length} chars; it reads best between 70 and 160`);

  assert.match(html, /<link rel="icon"/, 'the tab falls back to a blank page icon');
});
