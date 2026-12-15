// Phase 3 proof: the three case studies read answer-first, carry the consultant
// structure, and hold their shape on a phone as well as on a desktop.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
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

const squash = (s) => s.replace(/\s+/g, ' ').trim();
const strip = (html) => squash(html.replace(/<[^>]+>/g, ' '));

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

test('all three case studies are on the page with scripting unavailable', async () => {
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  const text = strip(html);
  for (const w of content.work) {
    assert.ok(html.includes(`id="${w.id}"`), `no anchor for ${w.id}`);
    for (const part of ['answer', 'problem', 'approach', 'thinking', 'impact']) {
      // Compare on text, so markup inside a field never fails the assertion.
      const needle = squash(w[part]).slice(0, 60);
      assert.ok(text.includes(needle),
        `${w.id}: "${part}" is missing from the no-JS page`);
    }
  }
});

test('the case studies appear in content order', async () => {
  const { html } = await page({ js: false });
  const positions = content.work.map((w) => html.indexOf(`id="${w.id}"`));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions,
    'cases are rendered out of order');
});

test('each case leads with the answer, before the problem', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('.case')].map((el) => {
      const answer = el.querySelector('.case-answer');
      const first = el.querySelector('.case-detail dd');
      return { id: el.id,
               answerTop: answer?.getBoundingClientRect().top ?? null,
               detailTop: first?.getBoundingClientRect().top ?? null };
    })`,
  });
  assert.equal(value.length, content.work.length, 'wrong number of .case blocks');
  for (const c of value) {
    assert.ok(c.answerTop !== null, `${c.id}: no .case-answer`);
    assert.ok(c.detailTop !== null, `${c.id}: no .case-detail`);
    assert.ok(c.answerTop < c.detailTop, `${c.id}: the answer does not come first`);
  }
});

test('the answer is set larger than the detail it introduces', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('.case')].map((el) => ({
      id: el.id,
      answer: parseFloat(getComputedStyle(el.querySelector('.case-answer')).fontSize),
      detail: parseFloat(getComputedStyle(el.querySelector('.case-detail dd')).fontSize),
    }))`,
  });
  assert.equal(value.length, content.work.length, `expected ${content.work.length} case blocks, found ${value.length}`);
  for (const c of value) {
    assert.ok(c.answer >= c.detail * 1.15,
      `${c.id}: answer ${c.answer}px vs detail ${c.detail}px — not a lede`);
  }
});

test('every case carries all four consultant labels, visibly', async () => {
  const want = ['Problem', 'Approach', 'How I thought about it', 'Impact'];
  const { value } = await page({
    script: `[...document.querySelectorAll('.case')].map((el) => ({
      id: el.id,
      labels: [...el.querySelectorAll('.case-detail dt')].map((dt) => ({
        text: dt.textContent.trim(),
        shown: getComputedStyle(dt).display !== 'none'
               && dt.getBoundingClientRect().width > 0,
      })),
    }))`,
  });
  assert.equal(value.length, content.work.length, `expected ${content.work.length} case blocks, found ${value.length}`);
  for (const c of value) {
    assert.deepEqual(c.labels.map((l) => l.text), want, `${c.id}: wrong labels`);
    for (const l of c.labels) assert.ok(l.shown, `${c.id}: "${l.text}" is not visible`);
  }
});

test('labels sit beside their text on a desktop and above it on a phone', async () => {
  const geometry = `[...document.querySelectorAll('.case-detail > *')].map((row) => {
    const dt = row.querySelector('dt').getBoundingClientRect();
    const dd = row.querySelector('dd').getBoundingClientRect();
    return { right: dt.right, bottom: dt.bottom, left: dd.left, top: dd.top };
  })`;
  const wide = await page({ width: 1440, script: geometry });
  assert.ok(wide.value.length >= content.work.length * 4, 'no label rows found');
  for (const r of wide.value) {
    assert.ok(r.right <= r.left + 1,
      `at 1440 a label overlaps its text (label ends ${r.right}, text starts ${r.left})`);
  }
  const narrow = await page({ width: 390, script: geometry });
  for (const r of narrow.value) {
    assert.ok(r.bottom <= r.top + 1,
      `at 390 a label is not stacked above its text (label ends ${r.bottom}, text starts ${r.top})`);
  }
});

test('case text keeps a readable line length on a wide screen', async () => {
  const { value } = await page({
    width: 1440,
    script: `(() => {
      const probe = document.createElement('span');
      probe.textContent = '0'.repeat(100);
      const dd = document.querySelector('.case-detail dd');
      probe.style.font = getComputedStyle(dd).font;
      probe.style.position = 'absolute'; probe.style.whiteSpace = 'pre';
      document.body.append(probe);
      const ch = probe.getBoundingClientRect().width / 100;
      probe.remove();
      return [...document.querySelectorAll('.case-answer, .case-detail dd')]
        .map((el) => Math.round(el.getBoundingClientRect().width / ch));
    })()`,
  });
  for (const chars of value) {
    assert.ok(chars <= 80, `a case column runs ~${chars} characters wide, over the 80 limit`);
  }
});

test('the links that exist are real, approved, and nothing else is linked out', async () => {
  const { html } = await page({ js: false });
  const section = html.slice(html.indexOf('id="work"'), html.indexOf('id="experience"'));
  const hrefs = [...section.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  const approved = content.work.filter((w) => w.link).map((w) => w.link.href);
  assert.deepEqual(hrefs, approved,
    'the work section links somewhere it was not given permission to link');
  for (const w of content.work.filter((w) => w.link)) {
    assert.ok(section.includes(`>${w.link.label}<`), `${w.id}: link label is missing`);
  }
});

test('case labels and meta clear WCAG AA contrast', async () => {
  const { value } = await page({
    script: `(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      return { bg, out: ['.case-detail dt', '.case-meta', '.case-index', '.case-answer']
        .map((sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { sel, color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight };
        }).filter(Boolean) };
    })()`,
  });
  assert.equal(value.out.length, 4, 'a case element is missing');
  for (const { sel, color, size, weight } of value.out) {
    const ratio = contrast(parseRgb(color), parseRgb(value.bg));
    const large = size >= 24 || (size >= 18.66 && Number(weight) >= 700);
    const floor = large ? 3 : 4.5;
    assert.ok(ratio >= floor,
      `${sel}: contrast ${ratio.toFixed(2)}:1, needs ${floor}:1`);
  }
});

test('no case study is wider than the screen it is read on', async () => {
  for (const width of [320, 390]) {
    const { value } = await page({
      width,
      script: `[...document.querySelectorAll('.case')].map((el) => ({
        id: el.id, right: Math.round(el.getBoundingClientRect().right) }))`,
    });
  assert.equal(value.length, content.work.length, `expected ${content.work.length} case blocks, found ${value.length}`);
    for (const c of value) {
      assert.ok(c.right <= width + 1, `${c.id} reaches ${c.right}px in a ${width}px viewport`);
    }
  }
});

test('every case shows a picture of the work, or says it is missing', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('.case')].map((el) => {
      const m = el.querySelector('.case-media');
      return { id: el.id, has: !!m, img: m?.tagName === 'IMG',
               draft: !!m?.querySelector('[data-draft]'),
               shown: m ? m.getBoundingClientRect().width > 0 : false };
    })`,
  });
  assert.equal(value.length, content.work.length);
  for (const c of value) {
    assert.ok(c.has, `${c.id}: no picture and no placeholder`);
    assert.ok(c.shown, `${c.id}: the picture slot is invisible`);
    assert.ok(c.img || c.draft,
      `${c.id}: a missing picture must carry a visible DRAFT mark`);
  }
});

test('the pictures that exist are sharp, sized up front, and lazy', async () => {
  const { value } = await page({
    script: `(async () => {
      const imgs = [...document.querySelectorAll('img.case-media')];
      const out = [];
      for (const img of imgs) {
        const loading = img.getAttribute('loading');
        img.loading = 'eager';
        await img.decode().catch(() => {});
        out.push({ id: img.closest('.case').id, loading,
                   alt: img.getAttribute('alt'),
                   w: img.getAttribute('width'), h: img.getAttribute('height'),
                   natural: img.naturalWidth,
                   shown: Math.round(img.getBoundingClientRect().width) });
      }
      return out;
    })()`,
  });
  const expected = content.work.filter((w) => w.media && !w.media.draft).length;
  assert.equal(value.length, expected, 'a supplied picture is not rendering');
  for (const img of value) {
    assert.ok(img.alt && img.alt.length > 20, `${img.id}: picture needs a real alt`);
    assert.ok(img.w && img.h, `${img.id}: width/height missing — the page will shift`);
    assert.equal(img.loading, 'lazy', `${img.id}: picture should load lazily`);
    assert.ok(img.natural >= img.shown,
      `${img.id}: ${img.natural}px source shown at ${img.shown}px — it will look soft`);
  }
});

test('on a phone the answer still comes before the picture', async () => {
  const { value } = await page({
    width: 390,
    script: `[...document.querySelectorAll('.case')].map((el) => ({
      id: el.id,
      answer: el.querySelector('.case-answer').getBoundingClientRect().top,
      media: el.querySelector('.case-media').getBoundingClientRect().top,
    }))`,
  });
  assert.equal(value.length, content.work.length);
  for (const c of value) {
    assert.ok(c.answer < c.media, `${c.id}: the picture pushes the answer down a phone screen`);
  }
});

test('on a desktop the picture sits in the rail, beside the argument', async () => {
  const { value } = await page({
    width: 1440,
    script: `[...document.querySelectorAll('.case')].map((el) => ({
      id: el.id,
      mediaRight: el.querySelector('.case-media').getBoundingClientRect().right,
      bodyLeft: el.querySelector('.case-body').getBoundingClientRect().left,
      headLeft: el.querySelector('.case-head').getBoundingClientRect().left,
      mediaLeft: el.querySelector('.case-media').getBoundingClientRect().left,
    }))`,
  });
  for (const c of value) {
    assert.ok(c.mediaRight <= c.bodyLeft + 1, `${c.id}: the picture runs into the argument`);
    assert.ok(Math.abs(c.mediaLeft - c.headLeft) <= 1,
      `${c.id}: the picture is off the rail's left edge`);
  }
});

test('case pictures are compressed enough to stay fast', async () => {
  let total = 0;
  for (const w of content.work) {
    if (!w.media || w.media.draft) continue;
    const { size } = await stat(join(ROOT, w.media.src));
    assert.ok(size < 300_000,
      `${w.id}: ${Math.round(size / 1024)}KB, budget is 300KB each`);
    total += size;
  }
  assert.ok(total < 700_000, `case pictures total ${Math.round(total / 1024)}KB, budget is 700KB`);
});
