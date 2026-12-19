// Round 3, Phase A proof: the black world, the four-word hook, and the front door.
// Every assertion is a rule Aiden set on 2026-12-18 ("replace all the white with
// black"; the COMMUNICATION / TIME MANAGEMENT / AI / RESULTS fade; a big name over
// four icon doors; envelope and LinkedIn at the very bottom), made falsifiable in
// a real browser.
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
const home = (opts) => render(`${server.origin}/index.html`, opts);

const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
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

test('the ground is black and the type is light — no white anywhere it used to be', async () => {
  const { value } = await home({
    script: `(() => {
      const cs = getComputedStyle(document.body);
      // Every painted background on the page, so a leftover chalk panel is caught
      // too, not just the body.
      const lit = [...document.querySelectorAll('body *')].filter((el) => {
        const bg = getComputedStyle(el).backgroundColor;
        if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') return false;
        const [r, g, b] = bg.match(/\\d+/g).slice(0, 3).map(Number);
        return (r + g + b) / 3 > 170;
      }).map((el) => el.className + ' :: ' + getComputedStyle(el).backgroundColor);
      return { bg: cs.backgroundColor, fg: cs.color, lit: lit.slice(0, 6) };
    })()`,
  });
  const bg = rgb(value.bg);
  assert.ok(lum(bg) < 0.03, `body ground is ${value.bg}, which is not black`);
  assert.ok(lum(rgb(value.fg)) > 0.5, `body type is ${value.fg}, which is not light on black`);
  assert.ok(contrast(bg, rgb(value.fg)) >= 7,
    `body type contrast is ${contrast(bg, rgb(value.fg)).toFixed(1)}:1, under AAA`);
  assert.deepEqual(value.lit, [], `still painting light panels: ${value.lit.join(' | ')}`);
});

test('the hook: four words, in Aiden’s order, one of them at a time', async () => {
  const { value } = await home({
    script: `(async () => {
      const intro = document.querySelector('.intro');
      if (!intro) return { missing: true };
      const words = [...intro.querySelectorAll('.intro-word')];
      const cover = { position: getComputedStyle(intro).position,
                      bg: getComputedStyle(intro).backgroundColor };
      // Sample each word's opacity across the whole sequence; a real hook shows
      // exactly one at a time, so no two may be lit together.
      const total = Number(intro.dataset.total);
      const samples = [];
      const t0 = performance.now();
      while (performance.now() - t0 < total + 900 && document.querySelector('.intro')) {
        samples.push(words.map((w) => Number(getComputedStyle(w).opacity)));
        await new Promise((r) => setTimeout(r, 40));
      }
      // A carousel crossfades: mid-turn the word leaving and the word arriving
      // both pass through the middle of the range, which is the turn itself and
      // not two words competing. What must never happen is two words both at
      // full strength — that would be a stack, and there would be no one word
      // to read. The faint slots sit far below this.
      const overlapping = samples.filter((s) => s.filter((o) => o > 0.9).length > 1).length;
      const peaks = words.map((_, i) => Math.max(...samples.map((s) => s[i] ?? 0)));
      return {
        words: words.map((w) => w.textContent.trim()),
        cover: cover.position, bg: cover.bg,
        overlapping, peaks, gone: !document.querySelector('.intro'),
      };
    })()`,
  });
  assert.ok(!value.missing, 'there is no intro overlay at all');
  assert.deepEqual(value.words.map((w) => w.toUpperCase()),
    ['COMMUNICATION', 'TIME MANAGEMENT', 'AI', 'RESULTS'],
    `the hook reads ${JSON.stringify(value.words)}`);
  assert.equal(value.cover, 'fixed', 'the hook does not cover the screen');
  assert.ok(lum(rgb(value.bg)) < 0.03, `the hook sits on ${value.bg}, not black`);
  assert.equal(value.overlapping, 0,
    'two words were at full strength at once — only one may ever be the one you read');
  for (const [i, p] of value.peaks.entries()) {
    assert.ok(p > 0.9, `word ${i + 1} never fully arrived (peak opacity ${p})`);
  }
  assert.ok(value.gone, 'the hook never gets out of the way');
});

for (const [label, width] of [['a desktop', 1440], ['a phone', 390]]) {
test(`the hook is a carousel on ${label}: the word before and the word next sit either side`, async () => {
  const { value } = await home({
    width,
    script: `(async () => {
      const intro = document.querySelector('.intro');
      const words = [...intro.querySelectorAll('.intro-word')];
      const step = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--intro-step'));
      const centre = innerWidth / 2;
      // Sample mid-hold on the third word, when all three slots are occupied
      // and nothing is moving.
      await new Promise((r) => setTimeout(r, step * 2 + step * 0.6));
      return words.map((w) => {
        const cs = getComputedStyle(w);
        const r = w.getBoundingClientRect();
        return { text: w.textContent.trim(), opacity: Number(cs.opacity),
                 offset: Math.round((r.left + r.width / 2) - centre),
                 width: Math.round(r.width),
                 // How much of it the reader can actually see.
                 onScreen: Math.round(Math.min(r.right, innerWidth) - Math.max(r.left, 0)) };
      });
    })()`,
  });
  const [prev, , next] = [value[1], value[2], value[3]];
  const active = value[2];

  assert.ok(active.opacity > 0.9, `the centre word is at ${active.opacity}`);
  assert.ok(Math.abs(active.offset) <= 2,
    `the centre word sits ${active.offset}px off centre`);

  for (const [side, w] of [['before', prev], ['next', next]]) {
    assert.ok(w.opacity > 0.05 && w.opacity < 0.5,
      `the word ${side} is at opacity ${w.opacity} — it must be faint, not hidden and not loud`);
    assert.ok(w.width > 0, `the word ${side} has collapsed`);
    assert.ok(w.onScreen >= 30,
      `only ${w.onScreen}px of the word ${side} is on screen — it is not peeking, it is gone`);
  }
  assert.ok(prev.offset < -100, `the previous word sits at ${prev.offset}px, not off to the left`);
  assert.ok(next.offset > 100, `the next word sits at ${next.offset}px, not off to the right`);
  // Faint neighbours must not sit under the word being read.
  assert.ok(prev.offset + prev.width / 2 < active.offset - active.width / 2 + 8,
    'the previous word overlaps the one in the centre');
  assert.ok(next.offset - next.width / 2 > active.offset + active.width / 2 - 8,
    'the next word overlaps the one in the centre');
});
}

test('the hook can be skipped, and never traps a reader who cannot see it', async () => {
  const { value } = await home({
    script: `(async () => {
      const skip = document.querySelector('.intro-skip');
      const before = !!document.querySelector('.intro');
      skip?.click();
      await new Promise((r) => setTimeout(r, 700));
      return { hadSkip: !!skip, before, after: !!document.querySelector('.intro'),
               scroll: getComputedStyle(document.documentElement).overflow };
    })()`,
  });
  assert.ok(value.hadSkip, 'no way to skip the hook');
  assert.ok(value.before, 'the hook was not running when the skip was pressed');
  assert.ok(!value.after, 'pressing skip did not dismiss the hook');
});

test('with JS off, nothing is hidden behind a hook that can never finish', async () => {
  const { value } = await render(`${server.origin}/index.html?nojs=1`, {
    script: `(async () => {
      // The page's authored entrance still runs without JS — it is pure CSS —
      // so let it land before asking whether the doors are usable.
      await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
      const intro = document.querySelector('.intro');
      const h1 = document.querySelector('h1');
      const doors = [...document.querySelectorAll('.door')];
      return {
        root: document.documentElement.className,
        introDisplay: intro ? getComputedStyle(intro).display : 'absent',
        h1: Number(getComputedStyle(h1).opacity),
        doorsClickable: doors.every((d) => getComputedStyle(d).pointerEvents !== 'none'
          && Number(getComputedStyle(d).opacity) > 0.9),
      };
    })()`,
  });
  assert.ok(!value.root.includes('js-intro'),
    'the hook class is on <html> even though no script ran');
  assert.equal(value.introDisplay, 'none', 'the hook paints over a page that can never dismiss it');
  assert.ok(value.h1 > 0.9, 'the headline is invisible without JS');
  assert.ok(value.doorsClickable, 'the doors are unclickable without JS');
});

test('reduced motion is never shown a word of the hook', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    media: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 300));
      const intro = document.querySelector('.intro');
      const h1 = document.querySelector('h1');
      return {
        introVisible: intro ? getComputedStyle(intro).display !== 'none'
          && Number(getComputedStyle(intro).opacity) > 0.01 : false,
        h1Visible: Number(getComputedStyle(h1).opacity) > 0.9,
      };
    })()`,
  });
  assert.ok(!value.introVisible, 'reduced motion still gets the hook flashing words at it');
  assert.ok(value.h1Visible, 'reduced motion cannot see the headline');
});

test('the front page is his name over the three statements', async () => {
  const { value } = await home({
    script: `(() => {
      const h1 = document.querySelector('h1');
      return { text: h1.textContent.replace(/\\s+/g, ' ').trim(),
               size: parseFloat(getComputedStyle(h1).fontSize),
               accent: getComputedStyle(h1.querySelector('.accent') || h1).color };
    })()`,
  });
  assert.match(value.text, /Aiden Lee/, `the headline does not say his name: ${value.text}`);
  for (const line of content.home.statements) {
    assert.ok(value.text.includes(line), `the headline is missing “${line}”`);
  }
  assert.ok(value.size >= 44, `the name is only ${value.size}px — Aiden asked for big`);
});

test('four doors, labelled Aiden’s way, each one a real page', async () => {
  const { value } = await home({
    script: `(() => [...document.querySelectorAll('.door')].map((a) => ({
      label: a.querySelector('.door-label').textContent.trim(),
      href: a.getAttribute('href'),
      icon: !!a.querySelector('svg'),
      tag: a.tagName,
      box: a.getBoundingClientRect().width,
    })))()`,
  });
  assert.equal(value.length, 4, `there are ${value.length} doors, not four`);
  assert.deepEqual(value.map((d) => d.label.toUpperCase()),
    ['PROJECTS', 'EXPERIENCE', 'ABOUT ME', 'HOBBIES']);
  for (const d of value) {
    assert.equal(d.tag, 'A', `“${d.label}” is a ${d.tag}, not a link`);
    assert.match(d.href, /\.html$/, `“${d.label}” points at ${d.href}, not a page`);
    assert.ok(d.icon, `“${d.label}” has no icon`);
    assert.ok(d.box >= 44, `“${d.label}” is only ${Math.round(d.box)}px wide`);
  }
});

test('every door actually resolves — no dead ends', async () => {
  for (const door of content.home.doors) {
    const res = await fetch(`${server.origin}/${door.href}`);
    assert.equal(res.status, 200, `${door.href} is a 404`);
  }
});

test('the envelope and the LinkedIn mark sit at the very bottom', async () => {
  const { value } = await home({
    script: `(() => {
      const marks = [...document.querySelectorAll('.reach a')].map((a) => ({
        href: a.getAttribute('href'),
        label: (a.getAttribute('aria-label') || a.textContent).trim(),
        svg: !!a.querySelector('svg'),
        top: a.getBoundingClientRect().top + scrollY,
      }));
      const doors = document.querySelector('.doors');
      return { marks, doorsBottom: doors.getBoundingClientRect().bottom + scrollY };
    })()`,
  });
  assert.equal(value.marks.length, 2, `expected an envelope and a LinkedIn mark, got ${value.marks.length}`);
  const [mail, li] = value.marks;
  assert.equal(mail.href, `mailto:${content.meta.email}`);
  assert.match(li.href, /linkedin\.com/);
  for (const m of value.marks) {
    assert.ok(m.svg, `“${m.label}” is not drawn as a mark`);
    assert.ok(m.label.length > 2, 'a bare icon link with no accessible name');
    assert.ok(m.top > value.doorsBottom, `“${m.label}” sits above the doors, not at the bottom`);
  }
});

test('the wheel has no ends: the last word flanks the first, and the first the last', async () => {
  const { value } = await home({
    script: `(async () => {
      const step = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--intro-step'));
      const centre = innerWidth / 2;
      const read = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(),
                 opacity: Number(getComputedStyle(el).opacity),
                 offset: Math.round((r.left + r.width / 2) - centre),
                 onScreen: Math.round(Math.min(r.right, innerWidth) - Math.max(r.left, 0)) };
      };
      // Mid-hold on the FIRST word: the wheel's tail should be on its left.
      await new Promise((r) => setTimeout(r, step * 0.6));
      const opening = { prev: read('.intro-edge.is-prev'), first: read('.intro-word') };
      // Mid-hold on the LAST word: the wheel's head should be on its right.
      await new Promise((r) => setTimeout(r, step * 3));
      const closing = { next: read('.intro-edge.is-next'),
                        last: read('.intro-word.is-final') };
      return { opening, closing };
    })()`,
  });
  const words = content.intro.words;

  const { prev, first } = value.opening;
  assert.ok(prev, 'there is no word closing the wheel on the left');
  assert.equal(prev.text, words.at(-1), `the word left of the first one reads “${prev.text}”`);
  assert.ok(first.opacity > 0.9, 'the first word is not the one being read');
  assert.ok(prev.opacity > 0.05 && prev.opacity < 0.5, `it is at opacity ${prev.opacity}`);
  assert.ok(prev.offset < -100, `it sits at ${prev.offset}px, not off to the left`);
  assert.ok(prev.onScreen >= 30, `only ${prev.onScreen}px of it is on screen`);

  const { next, last } = value.closing;
  assert.ok(next, 'there is no word closing the wheel on the right');
  assert.equal(next.text, words[0], `the word right of the last one reads “${next.text}”`);
  assert.ok(last.opacity > 0.9, 'the last word is not the one being read');
  assert.ok(Math.abs(last.offset) <= 2,
    `the last word has slid ${last.offset}px off centre — it must hold while the hook leaves`);
  assert.ok(next.opacity > 0.05 && next.opacity < 0.5, `it is at opacity ${next.opacity}`);
  assert.ok(next.offset > 100, `it sits at ${next.offset}px, not off to the right`);
  assert.ok(next.onScreen >= 30, `only ${next.onScreen}px of it is on screen`);
});

test('the hook has real depth: the flanking words are further away, not just turned', async () => {
  const { value } = await home({
    width: 1440,
    script: `(async () => {
      const step = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--intro-step'));
      await new Promise((r) => setTimeout(r, step * 1.6));   // mid-hold, word two
      const words = [...document.querySelectorAll('.intro-word')];
      const z = (el) => {
        const t = getComputedStyle(el).transform;
        if (!t.startsWith('matrix3d')) return { flat: true, z: 0 };
        const m = t.slice(9, -1).split(',').map(Number);
        return { flat: false, z: Math.round(m[14]) };
      };
      return {
        perspective: getComputedStyle(document.querySelector('.intro')).perspective,
        ring: getComputedStyle(document.querySelector('.intro-words')).transform,
        centre: z(words[1]), prev: z(words[0]), next: z(words[2]),
      };
    })()`,
  });
  assert.notEqual(value.perspective, 'none', 'the hook has no perspective — nothing can have depth');
  assert.ok(value.ring.startsWith('matrix3d'),
    `the ring the words sit on is flat (${value.ring})`);
  // The word being read is square on at the front, so the browser is entitled
  // to collapse its transform to a 2D matrix — what matters is that it is at
  // the front of the ring, not how the matrix is spelled.
  assert.ok(Math.abs(value.centre.z) <= 2,
    `the word being read sits at z ${value.centre.z} instead of square on at the front`);
  for (const [side, w] of [['before', value.prev], ['next', value.next]]) {
    assert.ok(!w.flat, `the word ${side} is on a flat plane, not the ring`);
    assert.ok(w.z < -80,
      `the word ${side} sits at z ${w.z} — it turns away without ever going away`);
  }
});
