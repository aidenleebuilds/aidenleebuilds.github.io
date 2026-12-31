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
      // The instant the third word comes round to the front, where the ease has
      // it barely creeping and all three slots are occupied. The ring is held
      // there by seeking its own animations rather than by sleeping for the two
      // steps it takes to arrive: the window where the front word is truly
      // centred is about 100ms wide, so a timer that fires late — which is what
      // a loaded machine does — samples the whip instead of the stop and the
      // word reads a few pixels off centre. Seeking reports the same geometry
      // whether the script starts on time or three seconds behind.
      for (const w of words) {
        for (const a of w.getAnimations()) { a.pause(); a.currentTime = step * 2; }
      }
      await new Promise((r) => requestAnimationFrame(r));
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

test('three doors, labelled Aiden’s way, each one a real page', async () => {
  const { value } = await home({
    script: `(() => [...document.querySelectorAll('.door')].map((a) => ({
      label: a.querySelector('.door-label').textContent.trim(),
      href: a.getAttribute('href'),
      // A door identifies its room at a glance. It was a drawn icon until
      // 2026-12-30, when each door became a window onto the room's own work;
      // either counts, nothing does not.
      icon: !!a.querySelector('svg, img'),
      tag: a.tagName,
      box: a.getBoundingClientRect().width,
    })))()`,
  });
  // Hobbies stopped being a room of its own on 2026-12-27 — Aiden folded it
  // into About me, so the hub is three doors and the fourth must be gone.
  assert.equal(value.length, 3, `there are ${value.length} doors, not three`);
  assert.deepEqual(value.map((d) => d.label.toUpperCase()),
    ['PROJECTS', 'EXPERIENCE', 'ABOUT ME']);
  assert.ok(!value.some((d) => /hobb/i.test(d.href) || /hobb/i.test(d.label)),
    'the hobbies door is still on the front page');
  for (const d of value) {
    assert.equal(d.tag, 'A', `“${d.label}” is a ${d.tag}, not a link`);
    assert.match(d.href, /\.html$/, `“${d.label}” points at ${d.href}, not a page`);
    assert.ok(d.icon, `“${d.label}” shows neither a drawing nor a picture of its room`);
    assert.ok(d.box >= 44, `“${d.label}” is only ${Math.round(d.box)}px wide`);
  }
});

test('the doors stand in one even row, centred on the page like everything else', async () => {
  // Dropping the fourth door left the row in a grid still cut for four: the
  // three survivors filled the first three columns and the whole block hung
  // off to the left of the name above it and the button below it, which no
  // screenshot of the desktop alone makes obvious. Narrow widths matter as
  // much — two columns put the odd door on a row of its own beside a hole.
  for (const width of [1440, 1024, 768, 430, 390, 360, 320]) {
    const { value } = await home({
      width,
      script: `(async () => {
        await document.fonts.ready;
        const mid = (el) => { const r = el.getBoundingClientRect();
                              return Math.round(r.left + r.width / 2); };
        const doors = [...document.querySelectorAll('.door')];
        const label = (d) => d.querySelector('.door-label');
        return {
          row: mid(document.querySelector('.doors')),
          name: mid(document.querySelector('.hero-name')
                 ?? document.querySelector('h1')),
          cta: mid(document.querySelector('.say-cta')
                ?? document.querySelector('a[href^="mailto"]')),
          tops: doors.map((d) => Math.round(d.getBoundingClientRect().top)),
          widths: doors.map((d) => Math.round(d.getBoundingClientRect().width)),
          // A label forced onto two lines is a door too narrow for its word.
          lines: doors.map((d) => Math.round(label(d).getBoundingClientRect().height
                 / parseFloat(getComputedStyle(label(d)).lineHeight))),
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      })()`,
    });

    assert.ok(Math.abs(value.row - value.name) <= 2,
      `at ${width}px the doors are centred on ${value.row} and his name on ${value.name}`);
    assert.ok(Math.abs(value.row - value.cta) <= 2,
      `at ${width}px the doors are centred on ${value.row} and the one action on ${value.cta}`);

    const [top] = value.tops;
    assert.ok(value.tops.every((t) => Math.abs(t - top) <= 1),
      `at ${width}px the doors are on different rows (tops ${value.tops.join(', ')}) `
      + '— an odd one out sits beside a hole');

    const [w] = value.widths;
    assert.ok(value.widths.every((x) => Math.abs(x - w) <= 1),
      `at ${width}px the doors are uneven: ${value.widths.join(', ')}`);

    assert.ok(value.lines.every((n) => n === 1),
      `at ${width}px a door label wraps onto ${Math.max(...value.lines)} lines — too narrow for its word`);

    assert.ok(!value.overflow, `at ${width}px the doors push the page sideways`);
  }
});

test('every door actually resolves — no dead ends', async () => {
  for (const door of content.home.doors) {
    const res = await fetch(`${server.origin}/${door.href}`);
    assert.equal(res.status, 200, `${door.href} is a 404`);
  }
});

test('the front page ends on the one action, with the address under it', async () => {
  const { value } = await home({
    script: `(() => {
      const cta = document.querySelector('.cta');
      const note = document.querySelector('.cta-note');
      const marks = [...document.querySelectorAll('.reach a')].map((a) => ({
        href: a.getAttribute('href'),
        label: (a.getAttribute('aria-label') || a.textContent).trim(),
        text: (a.querySelector('.reach-label')?.textContent ?? '').trim(),
        svg: !!a.querySelector('svg'),
        h: Math.round(a.getBoundingClientRect().height),
        top: a.getBoundingClientRect().top + scrollY,
        fill: getComputedStyle(a).backgroundColor,
      }));
      const ctaFill = getComputedStyle(cta).backgroundColor;
      const doors = document.querySelector('.doors');
      const r = cta.getBoundingClientRect();
      return {
        cta: { href: cta.getAttribute('href'), text: cta.textContent.trim(),
               w: Math.round(r.width), h: Math.round(r.height),
               top: r.top + scrollY },
        note: note ? note.textContent.trim() : null,
        noteIsLink: !!(note && note.closest('a')) || !!(note && note.querySelector('a')),
        marks,
        ctaFill,
        doorsBottom: doors.getBoundingClientRect().bottom + scrollY,
      };
    })()`,
  });

  // The site has one job, and it is this button.
  assert.equal(value.cta.href, `mailto:${content.meta.email}`, 'the button does not open an email');
  assert.equal(value.cta.text, content.home.cta.label, 'the button does not say what it does');
  assert.ok(value.cta.text.length > 2, 'the one action is an unlabelled icon again');
  assert.ok(value.cta.h >= 44, `the button is ${value.cta.h}px tall, under the 44px minimum`);
  assert.ok(value.cta.top > value.doorsBottom, 'the button sits above the doors, not after them');

  // A mailto: opens nothing on a machine with no mail client, so the address
  // has to be readable — and plain, so a click selects all of it rather than
  // following a link that will not work either.
  assert.equal(value.note, content.meta.email, 'the address is not printed under the button');
  assert.ok(!value.noteIsLink, 'the address is a link, so it cannot be copied where mailto: fails');

  // LinkedIn is the one secondary link; email is no longer duplicated here.
  assert.equal(value.marks.length, 1, `expected LinkedIn alone at the foot, got ${value.marks.length}`);
  const [li] = value.marks;
  assert.match(li.href, /linkedin\.com/);
  assert.ok(li.svg, 'LinkedIn is not drawn as a mark');
  assert.ok(li.label.length > 2, 'a bare icon link with no accessible name');
  assert.ok(li.top > value.doorsBottom, 'the LinkedIn mark sits above the doors');

  // Aiden asked on 2026-12-27 whether LinkedIn should be a second button. It
  // is not: the page keeps one filled action. But a bare “in” square is a
  // mystery glyph, so the mark now reads as words a stranger can parse —
  // while staying unfilled, so it never competes with the one action.
  assert.ok(li.text.length > 2,
    'the LinkedIn mark is still an unlabelled icon — no reader-visible words');
  assert.match(li.text, /linkedin/i, `the LinkedIn link reads “${li.text}”`);
  assert.ok(li.h >= 44,
    `the LinkedIn link is ${li.h}px tall, under the 44px minimum`);
  assert.notEqual(li.fill, value.ctaFill,
    'the LinkedIn link carries the same fill as the one action — that is two buttons');
  assert.match(li.fill, /rgba\(0, 0, 0, 0\)|transparent/,
    `the LinkedIn link is filled (${li.fill}), so it reads as a second button`);
});

test('the ring has no ends, and the word opposite shows through from behind', async () => {
  const { value } = await home({
    width: 1440,
    script: `(async () => {
      const step = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--intro-step'));
      const centre = innerWidth / 2;
      const snap = () => [...document.querySelectorAll('.intro-word')].map((el) => {
        const r = el.getBoundingClientRect();
        const t = getComputedStyle(el).transform;
        const m = t.startsWith('matrix3d') ? t.slice(9, -1).split(',').map(Number) : null;
        return { text: el.textContent.trim(),
                 opacity: Number(getComputedStyle(el).opacity),
                 offset: Math.round((r.left + r.width / 2) - centre),
                 width: Math.round(r.width),
                 onScreen: Math.round(Math.min(r.right, innerWidth) - Math.max(r.left, 0)),
                 // How far away the word is, read off what the reader actually
                 // sees: its painted height over its laid-out height. Depth is
                 // split between the word (out to the rim) and the ring (back
                 // by its own radius), so neither matrix alone gives it — but
                 // perspective does, and a turn about Y cannot touch height,
                 // so this is distance and nothing else. 1 is full size at the
                 // front; smaller is further away.
                 near: Number((r.height / el.offsetHeight).toFixed(3)),
                 mirrored: m ? m[0] < 0 : false };
      });
      // Both instants are seeked, not slept for — see the note in “the hook is
      // a carousel”. The ring is read where it is put rather than wherever a
      // timer happens to fire on a busy machine.
      const seek = (t) => {
        for (const el of document.querySelectorAll('.intro-word')) {
          for (const a of el.getAnimations()) { a.pause(); a.currentTime = t; }
        }
        return new Promise((r) => requestAnimationFrame(r));
      };
      await seek(step * 0.1);
      const opening = snap();
      await seek(step * 3.1);
      const closing = snap();
      return { opening, closing };
    })()`,
  });

  // Front, left, back, right — and which word is in each place at each moment.
  const places = (snap) => ({
    front: snap.findIndex((w) => w.opacity > 0.9),
    back: snap.findIndex((w) => w.mirrored),
  });

  for (const [when, snap, frontIdx] of [
    ['opening', value.opening, 0],
    ['closing', value.closing, 3],
  ]) {
    const p = places(snap);
    assert.equal(p.front, frontIdx,
      `at the ${when}, “${snap[p.front]?.text}” is being read, not “${snap[frontIdx].text}”`);

    const n = snap.length;
    const left = snap[(frontIdx - 1 + n) % n];
    const right = snap[(frontIdx + 1) % n];
    const back = snap[(frontIdx + 2) % n];

    // The ring closes: the word before the first one is the LAST one.
    assert.ok(left.offset < -100, `at the ${when}, “${left.text}” is not off to the left`);
    assert.ok(right.offset > 100, `at the ${when}, “${right.text}” is not off to the right`);
    for (const [side, w] of [['left', left], ['right', right]]) {
      assert.ok(w.opacity > 0.05 && w.opacity < 0.5,
        `at the ${when}, the word on the ${side} is at opacity ${w.opacity}`);
      assert.ok(w.onScreen >= 30,
        `at the ${when}, only ${w.onScreen}px of “${w.text}” is on screen`);
      // Not a fixed distance: a long word is slid further out than a short
      // one, so it reaches back further too. What has to hold is the ORDER —
      // front, then the sides, then the back — and that is width-independent.
      assert.ok(w.near < 0.95,
        `at the ${when}, “${w.text}” turns away without going away (${w.near} of full size)`);
    }

    // And the one opposite is seen THROUGH the ring: mirrored, far back, faint.
    assert.equal(p.back, (frontIdx + 2) % n,
      `at the ${when}, “${back.text}” should be the one at the back`);
    assert.ok(back.mirrored, `at the ${when}, “${back.text}” is not reversed`);
    assert.ok(back.near < Math.min(left.near, right.near),
      `at the ${when}, the back word (${back.near} of full size) is not further away `
      + `than both sides (${left.near}, ${right.near})`);
    assert.ok(snap[frontIdx].near > 0.98,
      `at the ${when}, the word being read is at ${snap[frontIdx].near} of full size — `
      + 'the word whose turn it is must be all the way in');
    assert.ok(back.opacity > 0.03 && back.opacity < 0.2,
      `at the ${when}, the back word is at opacity ${back.opacity} — it must be a hint, `
      + 'not hidden and not competing with the word being read');
    // The back word sits dead centre, so unlike the sides it is never meant to
    // run off an edge: the test is that ALL of it is there. Measuring it in
    // absolute pixels instead would fail on “AI” for no better reason than
    // that it is two letters long and a long way away.
    assert.ok(back.width > 8 && back.onScreen >= back.width - 1,
      `at the ${when}, the back word is ${back.width}px wide with only ${back.onScreen}px `
      + 'of it on screen — it must be small and far, not clipped or gone');
  }
});

test('the hook has real depth: the flanking words are further away, not just turned', async () => {
  const { value } = await home({
    width: 1440,
    script: `(async () => {
      const step = parseFloat(getComputedStyle(document.documentElement)
        .getPropertyValue('--intro-step'));
      const words = [...document.querySelectorAll('.intro-word')];
      // Word two, come round to the front — seeked, not slept for. See the note
      // in “the hook is a carousel”.
      for (const w of words) {
        for (const a of w.getAnimations()) { a.pause(); a.currentTime = step; }
      }
      await new Promise((r) => requestAnimationFrame(r));
      // A word's own computed transform says nothing about whether it LOOKS
      // straight — a roll inherited from the ring it hangs on never appears
      // there. So the lean is measured where the reader sees it: the painted
      // middle of the first letter against the painted middle of the last.
      // A word merely turned on its Y axis keeps those level, because the
      // turn is about a horizontal axis through its own middle; a word that
      // leans does not.
      const range = document.createRange();
      const midOf = (node, i) => {
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        return r.top + r.height / 2;
      };
      const read = (el) => {
        const t = getComputedStyle(el).transform;
        const r = el.getBoundingClientRect();
        const text = el.firstChild;
        return {
          flat: !t.startsWith('matrix3d'),
          // Distance, read off the painted height — see the note in “the ring
          // has no ends”. 1 is full size at the front.
          near: Number((r.height / el.offsetHeight).toFixed(3)),
          lean: Math.abs(midOf(text, 0) - midOf(text, text.length - 1)),
          y: Math.round(r.top + r.height / 2),
        };
      };
      return {
        perspective: getComputedStyle(document.querySelector('.intro')).perspective,
        middle: innerHeight / 2,
        centre: read(words[1]), prev: read(words[0]), next: read(words[2]),
        back: read(words[3]),
      };
    })()`,
  });
  assert.notEqual(value.perspective, 'none', 'the hook has no perspective — nothing can have depth');
  // Nothing in the hook is scaled by hand. A word is full size when it is the
  // word's turn and smaller the further round the ring it has got, and that is
  // perspective alone doing it — so these four numbers are the 3D.
  assert.ok(value.centre.near > 0.98,
    `the word being read is at ${value.centre.near} of full size — it has not come all the way in`);
  assert.ok(value.back.near < 0.6,
    `the word at the back is at ${value.back.near} of full size — it is not far enough away`);
  for (const [side, w] of [['before', value.prev], ['next', value.next]]) {
    assert.ok(!w.flat, `the word ${side} is on a flat plane, not the ring`);
    assert.ok(w.near < value.centre.near && w.near > value.back.near,
      `the word ${side} is at ${w.near} of full size — the sides must sit between `
      + `the front (${value.centre.near}) and the back (${value.back.near})`);
  }

  // The ring is tipped: the near face hangs below the two sides, and the far
  // face rides above them. Four words on one line is the thing this guards
  // against — that read as a row, not as a ring.
  const sides = (value.prev.y + value.next.y) / 2;
  assert.ok(value.centre.y - sides > 60,
    `the word at the front sits ${Math.round(value.centre.y - sides)}px below the sides — the ring is not tipped`);
  assert.ok(sides - value.back.y > 30,
    `the word at the back sits ${Math.round(sides - value.back.y)}px above the sides — the ring is not tipped`);

  // ...and a tipped ring is no excuse for crooked type. A word may be turned
  // away on its Y axis, never leaned: every baseline stays horizontal.
  // The threshold is 30px rather than 0 because a word riding above the eye
  // line and turned away converges a little all on its own — that is honest
  // perspective, not a lean, and it measures about 13px here. Rolling the
  // ring 19 degrees on its X axis, which is what this guards against, measures
  // about 79px. 30 sits in the gap and still catches a lean past ~7 degrees.
  for (const [name, w] of Object.entries(
    { front: value.centre, before: value.prev, next: value.next, back: value.back })) {
    assert.ok(w.lean < 30,
      `the word at the ${name} leans — its last letter sits ${w.lean.toFixed(1)}px off the level of its first`);
  }
});

test('the ring stops on the last word and holds it until the hook leaves', async () => {
  const { value } = await home({
    width: 1440,
    script: `(async () => {
      const intro = document.querySelector('.intro');
      const total = Number(intro.dataset.total);
      const words = [...document.querySelectorAll('.intro-word')];
      const centre = innerWidth / 2;
      // From the moment the ring has actually stopped to the frame the overlay
      // is taken away. Both ends are read off the page itself: the ring's own
      // animation says when it has arrived, and the overlay's removal says
      // when the hold is over. Timing the window from when this script happens
      // to start instead let a loaded machine run the loop past the end of the
      // hook, where a detached word reports no opacity at all and read as the
      // ring having gone round again.
      const last = words.length - 1;
      await Promise.all(words[last].getAnimations().map((a) => a.finished));
      const samples = [];
      const t0 = performance.now();
      let left = false;
      // The cap is the length of the whole hook again, so a hold that never
      // ends fails as a word held too long rather than hanging the suite.
      while (performance.now() - t0 < total) {
        if (!intro.isConnected) { left = true; break; }
        samples.push(words.map((w) => {
          const r = w.getBoundingClientRect();
          return { o: Number(getComputedStyle(w).opacity),
                   x: Math.round((r.left + r.width / 2) - centre) };
        }));
        await new Promise((r) => setTimeout(r, 50));
      }
      return { samples, last, left, held: Math.round(performance.now() - t0),
               text: words[last].textContent.trim() };
    })()`,
  });

  assert.ok(value.samples.length >= 8,
    `only ${value.samples.length} samples taken after the ring should have stopped`);

  for (const [i, snap] of value.samples.entries()) {
    const last = snap[value.last];
    assert.ok(last.o > 0.95,
      `“${value.text}” dimmed to ${last.o} at sample ${i} — the ring went round again`);
    assert.ok(Math.abs(last.x) <= 2,
      `“${value.text}” drifted ${last.x}px off centre at sample ${i}`);
    for (const [j, w] of snap.entries()) {
      if (j === value.last) continue;
      assert.ok(w.o < 0.5,
        `another word came back up to ${w.o} at sample ${i} — the ring did not stop`);
    }
  }

  assert.ok(value.left, `the hook never left — “${value.text}” is still up ${value.held}ms on`);

  // And it is held for a real beat, not just the length of the fade. Measured
  // off the clock rather than counted in samples, which undercounts by however
  // long each read of the four words takes.
  assert.ok(value.held >= 900,
    `the last word is only held ${value.held}ms after arriving; it should get a beat of its own`);
});
