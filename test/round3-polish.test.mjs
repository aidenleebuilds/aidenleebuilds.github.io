// Round 3, Phase D proof: the polish pass, applied to all five pages.
//
// The site has to hold up for a reader who turns motion down, doubles their
// text size, holds a 390px phone, never touches a mouse, or never gets JS at
// all — and the words have to read as typeset, not typed. Where this repeats
// the round 2 suite it is on purpose: those guarantees did not expire, they
// just have five pages to cover now instead of one.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf } from '../content.js';
import { gate } from '../tools/gate.mjs';
import { PAGES } from '../tools/sync.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = Object.keys(PAGES);
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());
const page = (file, opts) => render(`${server.origin}/${file}`, opts);

const REDUCE = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
const WELCOME = [{ name: 'prefers-reduced-motion', value: 'no-preference' }];

const parseRgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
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

/** Does any painted box reach past the side of the screen? */
const FITS = `(async () => {
  const intro = document.querySelector('.intro');
  if (intro) await new Promise((r) => setTimeout(r, Number(intro.dataset.total) + 100));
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
           over: over.slice(0, 8), total: over.length };
})()`;

/** Every element that paints its own words, with the first real colour behind it. */
const TEXT = `(() => {
  const opaque = (bg) => {
    const parts = bg.match(/[\\d.]+/g);
    return !!parts && (parts.length < 4 || Number(parts[3]) > 0.9);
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
    if (el.closest('.sr-only, .skip, .intro')) continue;
    const own = [...el.childNodes]
      .filter((n) => n.nodeType === 3 && n.textContent.trim())
      .map((n) => n.textContent.trim()).join(' ');
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.closest('[hidden]')) continue;
    rows.push({ sel: el.className || el.tagName, text: own.replace(/\\s+/g, ' ').slice(0, 36),
                color: cs.color, bg: bgOf(el),
                size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) });
  }
  return rows;
})()`;

/* ---- Motion ------------------------------------------------------------- */

for (const file of FILES) {
  test(`${file}: with motion turned down, nothing moves and nothing is stranded`, async () => {
    const { value } = await page(file, {
      media: REDUCE,
      script: `(async () => {
        await new Promise((r) => setTimeout(r, 300));
        // Every entrance in this design moves on Y or scales; a pure X shift is
        // layout (an axis tick centring itself), and is there in both modes.
        const moved = (t) => {
          if (t === 'none') return false;
          const m = t.match(/matrix\(([^)]+)\)/);
          if (!m) return true;
          const [a, , , d, , ty] = m[1].split(',').map(Number);
          return Math.abs(a - 1) > 0.01 || Math.abs(d - 1) > 0.01 || Math.abs(ty) > 0.5;
        };
        const stranded = [];
        for (const el of document.querySelectorAll('body *')) {
          // .face-hover is the one element whose resting state IS invisible:
          // Mr. Money's second expression waits at zero opacity for a pointer
          // that may never come. It is not an entrance that failed to run, so
          // it is named here rather than caught by a looser rule that would
          // also stop this check seeing a real one.
          if (el.closest('.sr-only, .skip, .intro, .face-hover')
              || el.hasAttribute('hidden')) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (Number(cs.opacity) < 0.99 || moved(cs.transform)) {
            stranded.push({ sel: el.className || el.tagName,
                            opacity: cs.opacity, transform: cs.transform });
          }
        }
        return { running: document.getAnimations().length,
                 scroll: getComputedStyle(document.documentElement).scrollBehavior,
                 intro: !!document.querySelector('.intro')
                   && getComputedStyle(document.querySelector('.intro')).display !== 'none',
                 stranded: stranded.slice(0, 6), total: stranded.length };
      })()`,
    });
    assert.equal(value.running, 0, 'animations still run under reduced motion');
    assert.equal(value.scroll, 'auto', 'smooth scrolling is still on under reduced motion');
    assert.ok(!value.intro, 'the hook still paints under reduced motion');
    assert.deepEqual(value.stranded, [],
      `${value.total} elements left mid-entrance under reduced motion`);
  });
}

test('for a reader who welcomes motion, the front page still enters as one piece', async () => {
  const { value } = await page('index.html', {
    media: WELCOME,
    script: `(async () => {
      document.querySelector('.intro-skip')?.click();
      await new Promise((r) => setTimeout(r, 60));
      return { running: document.getAnimations().length,
               name: getComputedStyle(document.querySelector('.front-name')).animationName,
               scroll: getComputedStyle(document.documentElement).scrollBehavior };
    })()`,
  });
  assert.equal(value.name, 'name-rise', 'the front page entrance is gone');
  assert.ok(value.running >= 4, `the front page no longer enters as one piece (${value.running} parts)`);
  assert.equal(value.scroll, 'smooth');
});

/* ---- Size: a small phone, a wide desktop, and a doubled text setting ----- */

for (const file of FILES) {
  for (const width of [320, 390, 768, 1440]) {
    test(`${file}: no sideways scroll at ${width}px`, async () => {
      const { value } = await page(file, { width, script: FITS });
      assert.ok(value.scrollW <= value.vw + 1,
        `${value.scrollW}px of content in ${value.vw}px`);
      assert.deepEqual(value.over, [], `${value.total} boxes run off the side`);
    });
  }

  for (const [label, width] of [['a desktop', 1440], ['a phone', 390]]) {
    test(`${file}: at 200% text it still fits ${label}`, async () => {
      const { value } = await page(file, { width, fontSize: 32, script: FITS });
      assert.ok(value.scrollW <= value.vw + 1,
        `the page scrolls sideways: ${value.scrollW}px of content in ${value.vw}px`);
      assert.deepEqual(value.over, [], `${value.total} boxes run off the side at 200% text`);
    });
  }
}

test('at 200% text every line of the front page is still readable in full', async () => {
  const { value } = await page('index.html', {
    width: 390, fontSize: 32,
    script: `(() => {
      const vw = document.documentElement.clientWidth;
      return [...document.querySelectorAll('.front-name, .h1-line')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), right: Math.round(r.right), vw };
      });
    })()`,
  });
  for (const line of value) {
    assert.ok(line.right <= line.vw + 1,
      `"${line.text}" reaches ${line.right}px in a ${line.vw}px screen`);
  }
});

/* ---- Touch and keyboard -------------------------------------------------- */

for (const file of FILES) {
  test(`${file}: every control is a 44px touch target on a phone`, async () => {
    const { value } = await page(file, {
      width: 390,
      script: `(async () => {
        document.querySelector('.intro-skip')?.click();
        await new Promise((r) => setTimeout(r, 60));
        return [...document.querySelectorAll('a[href], button')]
          .filter((el) => !el.classList.contains('skip') && !el.closest('[hidden]'))
          .map((el) => { const r = el.getBoundingClientRect();
            return { label: ((el.getAttribute('aria-label') || el.textContent || '').trim()
                       || el.className).slice(0, 28),
                     w: Math.round(r.width), h: Math.round(r.height) }; });
      })()`,
    });
    assert.ok(value.length >= 2, `${file} has almost nothing to touch`);
    for (const t of value) {
      assert.ok(t.h >= 44 && t.w >= 44,
        `"${t.label}" is ${t.w}x${t.h} — under the 44px touch target`);
    }
  });

  test(`${file}: the first Tab lands on a skip link the reader can see`, async () => {
    const { value } = await page(file, {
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
    assert.equal(value.href, '#main');
    assert.ok(value.top >= 0, `the focused skip link sits ${value.top}px off the top`);
    assert.ok(value.height >= 44, `the skip link is only ${value.height}px tall`);
    assert.ok(value.outline >= 2, 'the focused skip link shows no ring');
    assert.ok(!/transparent|rgba\(0, 0, 0, 0\)/.test(value.color),
      'the skip link’s focus ring is invisible');
  });

  test(`${file}: every Tab stop shows a ring`, async () => {
    // A tablist deliberately keeps its unselected tabs out of the tab order and
    // hands them to the arrow keys instead, so they are not stops to count.
    const focusable = 'a[href]:not([tabindex="-1"]), button:not([tabindex="-1"]), [tabindex="0"]';
    const probe = `(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const cs = getComputedStyle(a);
      return { label: ((a.getAttribute('aria-label') || a.textContent || '').trim()
                 || a.className).slice(0, 28),
               outline: parseFloat(cs.outlineWidth), style: cs.outlineStyle,
               color: cs.outlineColor };
    })()`;
    const { value: count } = await page(file, {
      script: `(async () => { document.querySelector('.intro-skip')?.click();
        await new Promise((r) => setTimeout(r, 60));
        return document.querySelectorAll('${focusable}').length; })()`,
    });
    assert.ok(count >= 3, `only ${count} focusable things on ${file}`);
    const { trace } = await page(file, { width: 1440, tab: count + 1, probe });
    const stops = trace.filter(Boolean);
    assert.ok(stops.length >= count, `only ${stops.length} of ${count} focusables took focus`);
    for (const s of stops) {
      assert.ok(s.outline >= 2 && s.style !== 'none',
        `"${s.label}" takes focus with no visible ring`);
      assert.ok(!/transparent|rgba\(0, 0, 0, 0\)/.test(s.color),
        `"${s.label}" has a transparent focus ring`);
    }
  });
}

/* ---- Contrast ------------------------------------------------------------ */

for (const file of FILES) {
  test(`${file}: every word clears WCAG AA against what sits behind it`, async () => {
    const { value } = await page(file, { script: TEXT });
    assert.ok(value.length >= 3, `the text probe only found ${value.length} elements on ${file}`);
    for (const row of value) {
      const ratio = contrast(parseRgb(row.color), parseRgb(row.bg));
      const large = row.size >= 24 || (row.size >= 18.66 && row.weight >= 700);
      const floor = large ? 3 : 4.5;
      assert.ok(ratio >= floor,
        `"${row.text}" (.${row.sel}) is ${ratio.toFixed(2)}:1 at ${row.size}px, needs ${floor}:1`);
    }
  });
}

test('the site is still legible with the reader’s own colours forced', async () => {
  const { value } = await page('index.html', {
    media: [{ name: 'forced-colors', value: 'active' }],
    script: `getComputedStyle(document.querySelector('.door')).forcedColorAdjust`,
  });
  assert.notEqual(value, 'none', 'the page overrides a forced-colours reader');
});

/* ---- The words ----------------------------------------------------------- */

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

test('nothing reaches any page that was never approved', async () => {
  const { ok, blocking } = gate(content);
  assert.deepEqual(blocking, [], 'the deploy gate is still blocking');
  assert.ok(ok);
  for (const file of FILES) {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    assert.ok(!/DRAFT/.test(html), `a DRAFT mark is still in ${file}`);
    assert.ok(!/lorem|ipsum|placeholder|TODO|TBD/i.test(html),
      `placeholder text is still in ${file}`);
  }
});

test('every page introduces itself to a browser tab and a search result', async () => {
  for (const file of FILES) {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    assert.match(html, /<html lang="en">/, `${file} does not say what language it is in`);

    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title, `${file} has no title`);
    assert.ok(title.includes(content.meta.name), `${file}'s tab does not carry his name`);
    assert.ok(title.length <= 60, `${file}'s title is ${title.length} chars — a tab will cut it`);

    const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(desc, `${file} has no description for a search result`);
    assert.ok(desc.length >= 70 && desc.length <= 160,
      `${file}'s search snippet is ${desc.length} chars; it reads best between 70 and 160`);

    assert.match(html, /<link rel="icon"/, `${file} falls back to a blank page icon`);
  }
});

// ---- The two shortcuts that follow you down a room ------------------------
// A room is one long scroll with the topbar gone and the one action at the
// very bottom. These are what a reader in the middle of it can reach. They
// are plain anchors, so what has to hold is that they are there with no
// script, that they are a real target under a thumb, and that they never sit
// over the last thing on the page.
const ROOMS = ['projects.html', 'experience.html', 'about.html'];

test('every room carries both shortcuts, script or no script', async () => {
  for (const file of ROOMS) {
    for (const js of [true, false]) {
      const { html } = await page(`${file}${js ? '' : '?nojs=1'}`, { js });
      const hrefs = [...html.matchAll(/<a class="float" href="([^"]+)"/g)].map((m) => m[1]);
      assert.deepEqual(hrefs, ['index.html', '#main'],
        `${file}${js ? '' : ' without JS'} does not carry home and back-to-top`);
      assert.ok(/aria-label="Page shortcuts"/.test(html), `${file} leaves the pair unnamed`);
    }
  }
});

test('the hub and the 404 go without — neither page scrolls', async () => {
  for (const file of FILES.filter((f) => !ROOMS.includes(f))) {
    const { html } = await page(file);
    assert.ok(!/class="floats"/.test(html),
      `${file} offers a back-to-top, but there is nothing above to go back to`);
  }
});

test('the shortcuts sit in the bottom corners and stay a thumb-sized target', async () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { value } = await page('experience.html', {
      width: w, height: h,
      script: `(() => {
        const [home, top] = [...document.querySelectorAll('.float')];
        // A DOMRect does not survive returnByValue — hand back plain numbers.
        const r = (el) => {
          const b = el.getBoundingClientRect();
          return { left: b.left, right: b.right, bottom: b.bottom, height: b.height };
        };
        return {
          fixed: getComputedStyle(document.querySelector('.floats')).position,
          home: r(home), top: r(top),
          labels: [home, top].map((el) => el.textContent.trim()),
        };
      })()`,
    });
    assert.equal(value.fixed, 'fixed', `at ${w}px the shortcuts scroll away with the page`);
    assert.ok(value.home.left < w / 2, `at ${w}px home is not in the left corner`);
    assert.ok(value.top.right > w / 2, `at ${w}px back-to-top is not in the right corner`);
    for (const [name, box] of [['home', value.home], ['top', value.top]]) {
      assert.ok(box.height >= 44, `at ${w}px ${name} is ${Math.round(box.height)}px tall`);
      assert.ok(box.bottom <= h, `at ${w}px ${name} hangs off the bottom of the screen`);
    }
    assert.ok(value.home.right < value.top.left,
      `at ${w}px the two shortcuts overlap each other`);
    assert.deepEqual(value.labels, ['Home', 'Top'], `at ${w}px the shortcuts lost their words`);
  }
});

test('scrolled to the end, the shortcuts clear the one action rather than cover it', async () => {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const { value } = await page('about.html', {
      width: w, height: h,
      script: `(async () => {
        scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 120));
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return { floats: r('.floats').top, cta: r('.cta').bottom,
                 reach: r('.reach-mark').bottom, note: r('.cta-note').bottom };
      })()`,
    });
    assert.ok(value.floats >= value.cta,
      `at ${w}px the shortcuts cover the email button at the end of the page`);
    assert.ok(value.floats >= value.note,
      `at ${w}px the shortcuts cover the email address at the end of the page`);
    assert.ok(value.floats >= value.reach,
      `at ${w}px the shortcuts cover the LinkedIn mark at the end of the page`);
  }
});

test('back-to-top goes to the true top and leaves no #main in the URL', async () => {
  const { value } = await page('experience.html', {
    media: REDUCE,
    script: `(async () => {
      scrollTo({ top: 1200, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
      const before = scrollY;
      document.querySelector('[data-to-top]').click();
      await new Promise((r) => setTimeout(r, 400));
      return { before, after: scrollY, hash: location.hash,
               focus: document.activeElement.id };
    })()`,
  });
  assert.ok(value.before > 1000, 'the page never scrolled, so the button proves nothing');
  assert.equal(value.after, 0, 'back-to-top stopped short of the top');
  assert.equal(value.hash, '', 'back-to-top left #main behind in the URL');
  assert.equal(value.focus, 'main', 'back-to-top moved the view but not the keyboard');
});

test('on a phone both shortcuts stay on screen, apart, and named — at any text size', async () => {
  for (const [w, h] of [[320, 568], [390, 844], [844, 390]]) {
    for (const fontSize of [null, 32]) {
      const opts = { width: w, height: h, script: `(async () => {
        scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 120));
        const [home, top] = [...document.querySelectorAll('.float')];
        const b = (el) => { const r = el.getBoundingClientRect();
          return { l: r.left, r: r.right, w: r.width, h: r.height }; };
        const name = (el) => (el.getAttribute('aria-label') || el.textContent).trim();
        return { home: b(home), top: b(top), names: [name(home), name(top)] };
      })()` };
      if (fontSize) opts.fontSize = fontSize;
      const { value } = await page('experience.html', opts);
      const at = `${w}x${h}${fontSize ? ' at 200% text' : ''}`;
      for (const [who, box] of [['home', value.home], ['top', value.top]]) {
        assert.ok(box.l >= 0 && box.r <= w,
          `${at}: ${who} runs off the screen (${Math.round(box.l)}–${Math.round(box.r)} in ${w}px)`);
        // 44px square is the floor for a thumb, words or no words.
        assert.ok(box.w >= 44 && box.h >= 44,
          `${at}: ${who} is ${Math.round(box.w)}x${Math.round(box.h)}`);
      }
      assert.ok(value.top.l > value.home.r,
        `${at}: the two shortcuts collide`);
      assert.deepEqual(value.names, ['Home', 'Top'],
        `${at}: a shortcut lost its name when its word was hidden`);
    }
  }
});

test('the shortcuts do not light up and stay lit after a tap', async () => {
  const { value } = await page('experience.html', {
    width: 390, height: 844,
    script: `(() => {
      // A touch screen matches (hover: none); the fill must be behind a query
      // so a tap cannot leave a button lit in the corner for the rest of the
      // visit. Proven from the stylesheet, since a CDP tap cannot strand :hover.
      const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules]);
      const bare = rules.filter((r) => r.selectorText?.includes('.float:hover'));
      const guarded = rules.filter((r) => r.media && [...r.cssRules]
        .some((x) => x.selectorText?.includes('.float:hover')));
      return { bare: bare.length, guarded: guarded.map((r) => r.media.mediaText) };
    })()`,
  });
  assert.equal(value.bare, 0, 'the shortcuts fill on :hover with no hover query around it');
  assert.ok(value.guarded.some((m) => m.includes('hover')),
    'the shortcuts have no hover-guarded fill at all');
});
