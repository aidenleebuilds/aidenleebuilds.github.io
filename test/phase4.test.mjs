// Phase 4 proof: experience scans, about carries a real photograph, and every
// road still leads to the same door — the email link.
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

test('every approved role is on the page with scripting unavailable', async () => {
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  const text = strip(html);
  for (const e of content.experience) {
    assert.ok(text.includes(e.org), `missing org: ${e.org}`);
    assert.ok(text.includes(e.dates), `missing dates for ${e.org}`);
    assert.ok(text.includes(squash(e.detail).slice(0, 60)), `missing detail for ${e.org}`);
  }
  for (const b of content.alsoBuilding) {
    assert.ok(text.includes(b.name), `missing: ${b.name}`);
    assert.ok(text.includes(squash(b.detail).slice(0, 40)), `missing detail for ${b.name}`);
  }
  assert.ok(text.includes(squash(content.about.paragraph).slice(0, 80)), 'about is missing');
});

test('the roles render as one entry each, in content order', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('.role')].map((el) => ({
      org: el.querySelector('.role-title')?.textContent.trim() ?? null,
      dates: el.querySelector('.role-dates')?.textContent.trim() ?? null,
      detail: !!el.querySelector('.role-detail'),
    }))`,
  });
  assert.equal(value.length, content.experience.length,
    `expected ${content.experience.length} roles, found ${value.length}`);
  value.forEach((row, i) => {
    const e = content.experience[i];
    assert.ok(row.org?.includes(e.org), `role ${i}: expected ${e.org}, got ${row.org}`);
    assert.equal(row.dates, e.dates, `role ${i}: dates out of step`);
    assert.ok(row.detail, `role ${i}: no detail`);
  });
});

test('dates sit beside the role on a desktop and above it on a phone', async () => {
  const geometry = `[...document.querySelectorAll('.role')].map((el) => {
    const d = el.querySelector('.role-dates').getBoundingClientRect();
    const t = el.querySelector('.role-title').getBoundingClientRect();
    return { right: d.right, bottom: d.bottom, left: t.left, top: t.top };
  })`;
  const wide = await page({ width: 1440, script: geometry });
  assert.ok(wide.value.length > 0, 'no roles found');
  for (const r of wide.value) {
    assert.ok(r.right <= r.left + 1, `at 1440 the dates overlap the role title`);
  }
  const narrow = await page({ width: 390, script: geometry });
  for (const r of narrow.value) {
    assert.ok(r.bottom <= r.top + 1, `at 390 the dates are not stacked above the role`);
  }
});

test('the portrait is real, sized up front, and never oversized', async () => {
  const { value } = await page({
    script: `(async () => {
      const img = document.querySelector('.portrait');
      if (!img) return null;
      const loading = img.getAttribute('loading');
      img.loading = 'eager';                 // it sits below the fold; force the fetch
      await img.decode().catch(() => {});
      const r = img.getBoundingClientRect();
      return { alt: img.getAttribute('alt'), w: img.getAttribute('width'),
               h: img.getAttribute('height'), loading,
               natural: img.naturalWidth, shown: Math.round(r.width),
               parent: Math.round(img.parentElement.getBoundingClientRect().width) };
    })()`,
  });
  assert.ok(value, 'no portrait on the page');
  assert.ok(value.alt && value.alt.length > 20, 'the portrait needs a descriptive alt');
  assert.ok(value.w && value.h, 'width/height missing — the page will shift as it loads');
  assert.equal(value.loading, 'lazy');
  assert.ok(value.natural > 0, 'the portrait failed to load');
  assert.ok(value.shown <= value.parent + 1, 'the portrait overflows its column');
  assert.ok(value.natural >= value.shown,
    `portrait is ${value.natural}px wide but displayed at ${value.shown}px — it will look soft`);
});

test('the portrait is compressed enough to stay fast', async () => {
  const { size } = await stat(join(ROOT, content.meta.photo.src));
  assert.ok(size < 400_000, `the photo is ${Math.round(size / 1024)}KB, budget is 400KB`);
});

test('every section points at the same door', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('a[href^="mailto:"]')].map((a) => ({
      href: a.getAttribute('href'),
      where: a.closest('section, footer')?.tagName.toLowerCase() ?? 'loose',
      top: a.getBoundingClientRect().top,
    }))`,
  });
  assert.ok(value.length >= 2, 'the email appears only once — it belongs top and bottom');
  for (const a of value) {
    assert.equal(a.href, `mailto:${content.contact.email}`, 'wrong email address');
  }
  assert.ok(value.some((a) => a.where === 'footer'), 'the page does not close on the email');
});

test('the page links only where it was given permission to', async () => {
  const { html } = await page({ js: false });
  const offsite = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  const approved = [
    ...content.work.filter((w) => w.link).map((w) => w.link.href),
    ...content.contact.links.map((l) => l.href),
  ];
  for (const href of offsite) {
    assert.ok(approved.includes(href), `unapproved outbound link: ${href}`);
  }
  assert.ok(!/github\.com/i.test(html), 'GitHub is deliberately omitted from this page');
  assert.ok(!/tel:/.test(html), 'there is no phone number on this page');
});

test('headings step down one level at a time', async () => {
  const { value } = await page({
    script: `[...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
      .map((h) => ({ level: Number(h.tagName[1]), text: h.textContent.trim().slice(0, 40) }))`,
  });
  assert.equal(value.filter((h) => h.level === 1).length, 1, 'there must be exactly one h1');
  for (let i = 1; i < value.length; i++) {
    assert.ok(value[i].level <= value[i - 1].level + 1,
      `heading jumps from h${value[i - 1].level} to h${value[i].level} at "${value[i].text}"`);
  }
});

test('experience, also building, about and contact all clear WCAG AA', async () => {
  const { value } = await page({
    script: `(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      return { bg, out: ['.role-dates', '.role-title', '.role-detail', '.also-name',
                         '.also-detail', '.about-text', '.about-edu', '.contact-email']
        .map((sel) => {
          const el = document.querySelector(sel);
          if (!el) return { sel, missing: true };
          const cs = getComputedStyle(el);
          return { sel, color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight };
        }) };
    })()`,
  });
  for (const row of value.out) {
    assert.ok(!row.missing, `${row.sel} is missing from the page`);
    const ratio = contrast(parseRgb(row.color), parseRgb(value.bg));
    const large = row.size >= 24 || (row.size >= 18.66 && Number(row.weight) >= 700);
    const floor = large ? 3 : 4.5;
    assert.ok(ratio >= floor, `${row.sel}: contrast ${ratio.toFixed(2)}:1, needs ${floor}:1`);
  }
});

test('nothing below the fold overflows a phone', async () => {
  const { value } = await page({
    width: 390,
    script: `[...document.querySelectorAll('.role, .also-list, .about, footer *')]
      .map((el) => ({ cls: el.className || el.tagName,
                      right: Math.round(el.getBoundingClientRect().right) }))
      .map((x) => x.right > 391 ? x : null).filter(Boolean)`,
  });
  const { value: count } = await page({ width: 390,
    script: `document.querySelectorAll('.role').length` });
  assert.equal(count, content.experience.length, 'the roles are not on the page');
  assert.deepEqual(value, [], 'content runs off the side of a phone');
});

test('the section nav points only at sections that exist', async () => {
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  const nav = html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
  assert.ok(nav.length > 0, 'there is no nav on the page');
  const hrefs = [...nav.matchAll(/href="(#[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, content.nav.map((n) => n.href), 'nav links are out of step');
  for (const href of hrefs) {
    assert.ok(html.includes(`id="${href.slice(1)}"`), `nav points at a missing section: ${href}`);
  }
  for (const n of content.nav) {
    assert.ok(nav.includes(`>${n.label}<`), `nav is missing its ${n.label} link`);
  }
});

test('the nav pins itself on a desktop and gets out of the way on a phone', async () => {
  const probe = `(() => {
    const header = document.querySelector('header');
    const nav = document.querySelector('.site-nav');
    return { position: getComputedStyle(header).position,
             navShown: getComputedStyle(nav).display !== 'none',
             height: Math.round(header.getBoundingClientRect().height) };
  })()`;
  const wide = await page({ width: 1440, script: probe });
  assert.equal(wide.value.position, 'sticky', 'the nav does not stay put on a desktop');
  assert.ok(wide.value.navShown, 'the nav is hidden on a desktop');
  assert.ok(wide.value.height <= 80, `the pinned bar eats ${wide.value.height}px of screen`);

  const narrow = await page({ width: 390, script: probe });
  assert.equal(narrow.value.position, 'static', 'the bar is pinned on a phone');
  assert.ok(!narrow.value.navShown, 'the nav crowds the phone header');
});

test('a jump leaves its heading clear of the pinned bar', async () => {
  const { value } = await page({
    width: 1440,
    script: `(() => {
      const header = Math.round(document.querySelector('header').getBoundingClientRect().height);
      return { header, targets: [...document.querySelectorAll('.site-nav a')].map((a) => {
        const el = document.querySelector(a.getAttribute('href'));
        return { id: el?.id ?? null,
                 margin: parseFloat(getComputedStyle(el).scrollMarginTop) || 0 };
      }) };
    })()`,
  });
  assert.equal(value.targets.length, content.nav.length, 'the nav is not on the page');
  for (const t of value.targets) {
    assert.ok(t.id, 'a nav link has no target');
    assert.ok(t.margin >= value.header,
      `#${t.id} would land under the ${value.header}px bar (clearance ${t.margin}px)`);
  }
});

test('the nav links are real touch targets where they are shown', async () => {
  const { value } = await page({
    width: 1024,
    script: `[...document.querySelectorAll('.site-nav a')].map((a) => ({
      label: a.textContent.trim(), h: Math.round(a.getBoundingClientRect().height) }))`,
  });
  assert.equal(value.length, content.nav.length);
  for (const a of value) assert.ok(a.h >= 44, `"${a.label}" is only ${a.h}px tall`);
});
