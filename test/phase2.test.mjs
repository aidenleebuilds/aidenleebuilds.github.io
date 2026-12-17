// Phase 2 proof: the design holds up where it actually has to —
// at 390px, at 200% text, under reduced motion, and for a keyboard.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, stat } from 'node:fs/promises';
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

// Relative luminance per WCAG 2.x.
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

test('the self-hosted font is small enough to stay fast', async () => {
  const dir = join(ROOT, 'assets/fonts');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.woff2'));
  assert.ok(files.length > 0, 'no self-hosted font found');
  let total = 0;
  for (const f of files) total += (await stat(join(dir, f))).size;
  assert.ok(total < 100_000, `fonts total ${Math.round(total / 1024)}KB, budget is 100KB`);
});

test('fonts are self-hosted — no third-party requests at all', async () => {
  const { html } = await page({ js: false });
  assert.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html),
    'page still references Google Fonts; the brief requires self-hosting');
  const external = [...html.matchAll(/(?:href|src)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  const offsite = external.filter((u) => !/^https:\/\/(www\.)?(youtube|linkedin)\.com/.test(u));
  assert.deepEqual(offsite, [], `page loads third-party resources: ${offsite.join(', ')}`);
});

test('the headline is the one bold moment, and it is real text', async () => {
  const { value } = await page({
    script: `(() => {
      const h1 = document.querySelector('h1');
      const cs = getComputedStyle(h1);
      return { text: h1.textContent.replace(/\\s+/g,' ').trim(),
               px: parseFloat(cs.fontSize), family: cs.fontFamily };
    })()`,
  });
  assert.equal(value.text, content.hero.headline);
  assert.ok(value.px >= 56, `headline is only ${value.px}px at 1440 — not a bold moment`);
  assert.match(value.family, /Big Shoulders Display/);
});

test('body and muted text clear WCAG AA contrast', async () => {
  const { value } = await page({
    script: `(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      const out = [];
      for (const sel of ['p', '.proof-caption', '.site-where', 'a']) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const cs = getComputedStyle(el);
        out.push({ sel, color: cs.color, size: parseFloat(cs.fontSize),
                   weight: cs.fontWeight });
      }
      return { bg, out };
    })()`,
  });
  const bg = parseRgb(value.bg);
  for (const { sel, color, size, weight } of value.out) {
    const ratio = contrast(parseRgb(color), bg);
    const large = size >= 24 || (size >= 18.66 && Number(weight) >= 700);
    const floor = large ? 3 : 4.5;
    assert.ok(ratio >= floor,
      `${sel}: contrast ${ratio.toFixed(2)}:1 against the page, needs ${floor}:1`);
  }
});

for (const width of [320, 390, 768, 1440]) {
  test(`no horizontal overflow at ${width}px`, async () => {
    const { value } = await page({
      width,
      script: `({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth })`,
    });
    assert.ok(value.scroll <= value.inner + 1,
      `content is ${value.scroll}px wide in a ${value.inner}px viewport`);
  });
}

test('still readable with no sideways scroll at 200% text', async () => {
  const { value } = await page({
    width: 390,
    script: `(() => {
      document.documentElement.style.fontSize = '32px';   // 200% of a 16px root
      void document.body.offsetHeight;
      return { scroll: document.documentElement.scrollWidth, inner: window.innerWidth };
    })()`,
  });
  assert.ok(value.scroll <= value.inner + 1,
    `at 200% text the page is ${value.scroll}px wide in ${value.inner}px`);
});

test('every control is a 44px touch target on a phone', async () => {
  const { value } = await page({
    width: 390,
    script: `[...document.querySelectorAll('a, button')].map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim().slice(0, 30), h: Math.round(r.height),
               inline: !!el.closest('p'),
               // Not rendered at this width — nothing to tap. Controls that are
               // hidden on a phone are proved separately, where they are shown.
               hidden: r.width === 0 && r.height === 0 };
    })`,
  });
  const controls = value.filter((c) => !c.inline && !c.hidden);
  assert.ok(controls.length > 0, 'no controls found');
  for (const c of controls) {
    assert.ok(c.h >= 44, `"${c.text}" is only ${c.h}px tall, needs 44px`);
  }
});

test('motion stops completely under prefers-reduced-motion', async () => {
  const { value } = await page({
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `[...document.querySelectorAll('*')].map((el) => {
      const cs = getComputedStyle(el);
      return { a: cs.animationDuration, t: cs.transitionDuration };
    }).filter((x) => (parseFloat(x.a) || 0) > 0.01 || (parseFloat(x.t) || 0) > 0.01)`,
  });
  assert.deepEqual(value, [], 'elements still animate under reduced motion');
});

test('nothing is hidden by the entrance animation when it cannot run', async () => {
  const { value } = await page({
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `[...document.querySelectorAll('h1, .hero p, .proof-figure')].map((el) => {
      const cs = getComputedStyle(el);
      return { tag: el.className || el.tagName, opacity: cs.opacity };
    }).filter((x) => Number(x.opacity) < 1)`,
  });
  assert.deepEqual(value, [], 'content left invisible under reduced motion');
});

test('keyboard focus is visible and not the browser default alone', async () => {
  const { value } = await page({
    script: `(() => {
      const a = document.querySelector('a[href^="mailto:"]');
      a.focus();
      const cs = getComputedStyle(a, null);
      return { outline: cs.outlineStyle, width: cs.outlineWidth, offset: cs.outlineOffset };
    })()`,
  });
  assert.notEqual(value.outline, 'none', 'focus ring removed');
  assert.ok(parseFloat(value.width) >= 2, `focus ring is only ${value.width}`);
});
