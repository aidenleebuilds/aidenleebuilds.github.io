// Round 4 proof: the two changes that serve the one job the site has.
//
//   • A door says what is behind it. The hub was three icons and three words,
//     and the hover that filled them solid blue was the only thing that told a
//     reader anything — which the phone, the path PRODUCT.md calls primary,
//     never gets. The note under each label is the pick-note the rooms already
//     use, moved to the page where the choosing actually happens.
//   • The address under the button can be taken in one click. content.js has
//     said since round 3 that it is printed "because a mailto: on a machine
//     with no mail client set up does nothing at all, silently"; until now the
//     reader on that locked-down laptop still had to select it by hand.
//
// Both degrade: the notes are plain markup, and with no script the address is
// the same unselectable-free paragraph it has always been.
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
const PAGES = ['index.html', 'projects.html', 'experience.html', 'about.html'];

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
// A note sits on the door's own fill, so flatten any translucency onto it
// before measuring — rgba(x, 0.78) on blue is not rgba(x, 0.78) on black.
const over = (fg, bg) => {
  const a = Number(fg.match(/[\d.]+/g)?.[3] ?? 1);
  return rgb(fg).map((c, i) => c * a + bg[i] * (1 - a));
};

// ---- A door says what is behind it ---------------------------------------

test('every door carries a note, and the note is not just the label again', async () => {
  const { value } = await home({
    script: `(() => [...document.querySelectorAll('.door')].map((d) => ({
      label: d.querySelector('.door-label')?.textContent.trim(),
      note: d.querySelector('.door-note')?.textContent.trim() ?? null,
    })))()`,
  });

  assert.equal(value.length, 3, `there are ${value.length} doors, not three`);
  for (const d of value) {
    assert.ok(d.note, `the “${d.label}” door still says nothing about what is behind it`);
    assert.ok(d.note.toLowerCase() !== d.label.toLowerCase(),
      `the “${d.label}” door's note only repeats its label`);
  }
  assert.equal(new Set(value.map((d) => d.note)).size, 3,
    'two doors are making the same promise');
});

test('the notes count what is actually in the rooms, so they cannot drift', async () => {
  // The whole point of a count on the front page is that it is true. These are
  // written as words in content.js, so this is the guard that fails the day a
  // fourth project lands and the hub still says three.
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
                  eight: 8, nine: 9, ten: 10 };
  const counted = {
    projects: content.work.length,
    experience: content.experience.length,
  };

  let checked = 0;
  for (const door of content.home.doors) {
    // Only the doors that open onto a countable room. "Davis, class of 2030"
    // has a number in it and is counting nothing.
    if (!(door.id in counted)) continue;
    const note = door.note ?? '';
    const word = note.toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/);
    const digit = note.match(/\b(\d+)\b/);
    const claimed = word ? WORDS[word[1]] : digit ? Number(digit[1]) : null;
    if (claimed === null) continue;      // a note that counts nothing is free to say anything
    checked += 1;
    assert.equal(claimed, counted[door.id],
      `the ${door.id} door promises ${claimed}, but the room holds ${counted[door.id]}`);
  }

  // Both countable doors must actually be counting, or the guard guards air.
  assert.equal(checked, Object.keys(counted).length,
    'a door onto a countable room stopped saying how much is in it, '
    + 'so nothing is holding the front page to the truth any more');
});

test('a note is readable on the door at rest and on the blue fill under the pointer', async () => {
  const { value } = await home({
    script: `(async () => {
      await document.fonts.ready;
      const door = document.querySelector('.door');
      const note = door.querySelector('.door-note');
      const rest = { fg: getComputedStyle(note).color,
                     bg: getComputedStyle(door).backgroundColor,
                     size: parseFloat(getComputedStyle(note).fontSize) };
      // There is no way to force :hover from script, so read the authored rule
      // instead: whatever the sheet promises the note under a pointer.
      // Match on what the rule is FOR, not on how it is spelled: the selector
      // grew :focus-visible on 2026-12-30 and a literal match went stale.
      let hoverFg = null;
      for (const sheet of document.styleSheets) {
        for (const rule of sheet.cssRules ?? []) {
          const sel = rule.selectorText;
          if (sel && sel.includes('.door-note') && sel.includes(':hover')
              && rule.style.color) {
            hoverFg = rule.style.color;
          }
        }
      }
      return { ...rest, hoverFg };
    })()`,
  });

  const board = rgb('rgb(10, 11, 13)');
  const blue = rgb('rgb(92, 140, 255)');

  assert.ok(value.size >= 11,
    `the door note is ${value.size}px, too small to be read at a glance`);
  assert.ok(contrast(over(value.fg, board), board) >= 4.5,
    `the note at rest is ${contrast(over(value.fg, board), board).toFixed(2)}:1 on the board, under AA`);
  assert.ok(value.hoverFg,
    'the note has no rule for the blue fill, so it smudges the moment a pointer lands');
  assert.ok(contrast(over(value.hoverFg, blue), blue) >= 4.5,
    `the note on the blue fill is ${contrast(over(value.hoverFg, blue), blue).toFixed(2)}:1, under AA`);
});

test('the notes survive the narrow widths and 200% text without breaking the row', async () => {
  for (const [width, zoom] of [[1440, 1], [768, 1], [390, 1], [320, 1], [390, 2], [1440, 2]]) {
    const { value } = await home({
      width,
      script: `(async () => {
        document.documentElement.style.fontSize = ${zoom === 2 ? '"200%"' : '""'};
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(r));
        const doors = [...document.querySelectorAll('.door')];
        return {
          tops: doors.map((d) => Math.round(d.getBoundingClientRect().top)),
          notesVisible: doors.every((d) => {
            const n = d.querySelector('.door-note');
            return !!n && n.getBoundingClientRect().height > 0;
          }),
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      })()`,
    });

    assert.ok(value.notesVisible,
      `at ${width}px${zoom === 2 ? ' and 200% text' : ''} a door note has collapsed to nothing`);
    const [top] = value.tops;
    assert.ok(value.tops.every((t) => Math.abs(t - top) <= 1),
      `at ${width}px${zoom === 2 ? ' and 200% text' : ''} the doors fell onto different rows `
      + `(tops ${value.tops.join(', ')})`);
    assert.ok(!value.overflow,
      `at ${width}px${zoom === 2 ? ' and 200% text' : ''} the notes pushed the page sideways`);
  }
});

test('the notes are plain markup — they are all still there with no script at all', async () => {
  const { html } = await render(`${server.origin}/index.html?nojs=1`, { js: false });
  for (const door of content.home.doors) {
    assert.ok(html.includes(door.note),
      `“${door.note}” is missing from the page a reader gets with scripting off`);
  }
});

// ---- The address can be taken in one click --------------------------------

test('the address becomes one control, on every page, and says what it does', async () => {
  for (const page of PAGES) {
    const { value } = await render(`${server.origin}/${page}`, {
      script: `(async () => {
        await new Promise((r) => setTimeout(r, 300));
        const copy = document.querySelector('.cta-copy');
        if (!copy) return { missing: true };
        const r = copy.getBoundingClientRect();
        return {
          tag: copy.tagName,
          type: copy.getAttribute('type'),
          label: (copy.getAttribute('aria-label') || '').toLowerCase(),
          text: copy.textContent.trim(),
          live: !!document.querySelector('.cta-copy-said[aria-live]'),
          w: Math.round(r.width), h: Math.round(r.height),
        };
      })()`,
    });

    assert.ok(!value.missing, `${page} never upgraded the address into a copy control`);
    assert.equal(value.tag, 'BUTTON', `on ${page} the address is a ${value.tag}, not a button`);
    // A bare <button> inside a form would submit it; this one never should.
    assert.equal(value.type, 'button', `on ${page} the copy control has no type="button"`);
    assert.ok(value.label.includes('copy'),
      `on ${page} the control is named “${value.label}” — it never says it copies`);
    assert.ok(value.text.includes(content.home.cta.address),
      `on ${page} the control no longer shows the address itself`);
    assert.ok(value.live,
      `on ${page} nothing announces the copy, so a screen reader hears no confirmation`);
    assert.ok(value.h >= 24 && value.w >= 44,
      `on ${page} the copy control is ${value.w}x${value.h}px, too small to hit`);
  }
});

test('pressing it puts the address on the clipboard and says so, then goes quiet again', async () => {
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 300));
      // The headless browser has no clipboard permission, so stand in for it
      // and record what the page tried to write.
      let written = null;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: (t) => { written = t; return Promise.resolve(); } },
      });
      const copy = document.querySelector('.cta-copy');
      const said = document.querySelector('.cta-copy-said');
      const before = said.textContent.trim();
      copy.click();
      await new Promise((r) => setTimeout(r, 120));
      const during = said.textContent.trim();
      const lit = copy.classList.contains('is-copied');
      // Then it must hand the address back rather than staying "Copied" forever.
      await new Promise((r) => setTimeout(r, 2600));
      return { written, before, during, lit, after: said.textContent.trim(),
               stillLit: copy.classList.contains('is-copied'),
               text: copy.textContent.trim() };
    })()`,
  });

  assert.equal(value.written, content.home.cta.address,
    `it put “${value.written}” on the clipboard, not his address`);
  assert.equal(value.before, '', 'the page announces a copy before anyone has copied anything');
  assert.match(value.during, /copied/i, `it confirmed with “${value.during}”`);
  assert.ok(value.lit, 'nothing visible changed, so a sighted reader cannot tell it worked');
  assert.equal(value.after, '', 'the confirmation never clears, so the next copy announces nothing new');
  assert.ok(!value.stillLit, 'the control is still lit minutes later, as if freshly pressed');
  assert.ok(value.text.includes(content.home.cta.address),
    'the control kept the confirmation instead of handing the address back');
});

test('the tick never lands on top of the address, at any text size', async () => {
  // It did. The tick is sized in rem and grows with the reader's text size;
  // the padding that made room for it was clamped in vw and did not. At 200%
  // text on a phone the mark sat 18px over the address it was confirming.
  for (const [width, fontSize] of [[1440, 16], [768, 16], [390, 16], [320, 16],
                                   [1440, 32], [390, 32], [320, 32]]) {
    const { value } = await render(`${server.origin}/index.html`, {
      width, fontSize,
      script: `(async () => {
        await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 300));
        const b = document.querySelector('.cta-copy');
        b.classList.add('is-copied');                 // the state the tick shows in
        await new Promise((r) => requestAnimationFrame(r));
        const tick = b.querySelector('.cta-copy-tick').getBoundingClientRect();
        const text = b.querySelector('.cta-copy-text').getBoundingClientRect();
        const box = b.getBoundingClientRect();
        return { clear: Math.round(text.left - tick.right),
                 insideLeft: Math.round(tick.left - box.left),
                 tickW: Math.round(tick.width),
                 overflow: document.documentElement.scrollWidth > innerWidth + 1 };
      })()`,
    });

    const at = `at ${width}px with ${fontSize}px text`;
    assert.ok(value.tickW > 0, `${at} the tick has no size`);
    assert.ok(value.clear >= 0,
      `${at} the tick overlaps the address by ${-value.clear}px`);
    assert.ok(value.insideLeft >= 0,
      `${at} the tick hangs ${-value.insideLeft}px outside the control`);
    assert.ok(!value.overflow, `${at} the copied control pushes the page sideways`);
  }
});

test('a browser that refuses the clipboard selects the address instead of lying', async () => {
  // Locked-down laptops are the whole reason this control exists. If the copy
  // is denied, the reader must still end up able to press Cmd-C — and must not
  // be told the copy worked.
  const { value } = await render(`${server.origin}/index.html`, {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 300));
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      });
      const copy = document.querySelector('.cta-copy');
      const said = document.querySelector('.cta-copy-said');
      copy.click();
      await new Promise((r) => setTimeout(r, 160));
      const sel = String(getSelection());
      return { said: said.textContent.trim(), sel,
               lit: copy.classList.contains('is-copied') };
    })()`,
  });

  assert.ok(!/copied/i.test(value.said),
    `the clipboard was refused and the page still said “${value.said}”`);
  assert.ok(!value.lit, 'the clipboard was refused and the control still lit up as if it worked');
  assert.ok(value.sel.includes(content.home.cta.address),
    `nothing was selected for the reader to copy by hand (selection was “${value.sel}”)`);
});

test('with no script the address is still there, readable, and selectable in one gesture', async () => {
  for (const page of PAGES) {
    const { html, value } = await render(`${server.origin}/${page}?nojs=1`, {
      js: false,
      script: `(() => {
        const note = document.querySelector('.cta-note');
        return { select: getComputedStyle(note).webkitUserSelect || getComputedStyle(note).userSelect,
                 buttons: document.querySelectorAll('.cta-copy').length };
      })()`,
    });
    assert.ok(html.includes(content.home.cta.address),
      `${page} loses his address entirely when scripting is off`);
    assert.equal(value.buttons, 0,
      `${page} ships a dead copy button to a reader who has no script to run it`);
    assert.equal(value.select, 'all',
      `${page} makes a no-script reader select the address character by character`);
  }
});

// ---- The five words are not pretending to be buttons ----------------------

test('“How I try to work” does not wear the shape the site uses for links', async () => {
  // Aiden, 2026-12-30: "dont make them look clickable (cuz in reality i got
  // nothing to say for those)". Every bordered cell on this site — a door, a
  // pick, a home shortcut — fills blue and goes somewhere. These five did not,
  // and wore the same 1px rule anyway.
  const { value } = await render(`${server.origin}/about.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const words = [...document.querySelectorAll('.word')];
      const door = { border: '1px solid rgb(47, 51, 59)' };
      return {
        n: words.length,
        tags: [...new Set(words.map((w) => w.tagName))],
        links: words.filter((w) => w.closest('a, button')).length,
        borders: [...new Set(words.map((w) => {
          const cs = getComputedStyle(w);
          return [cs.borderTopWidth, cs.borderRightWidth,
                  cs.borderBottomWidth, cs.borderLeftWidth].join(' ');
        }))],
        cursors: [...new Set(words.map((w) => getComputedStyle(w).cursor))],
      };
    })()`,
  });

  assert.equal(value.n, content.about.guiding.length,
    `there are ${value.n} words on the page and ${content.about.guiding.length} in content.js`);
  assert.deepEqual(value.tags, ['LI'], `a guiding word is a ${value.tags.join('/')}`);
  assert.equal(value.links, 0, 'a guiding word is inside a link or a button');
  assert.deepEqual(value.cursors, ['auto'],
    `a guiding word shows the ${value.cursors.join('/')} cursor, which promises a click`);
  // The box is the promise. Four 1px sides is the shape every real control on
  // this site wears, so an inert word may not wear it.
  for (const b of value.borders) {
    assert.notEqual(b, '1px 1px 1px 1px',
      'the guiding words still wear the full bordered box the doors and picks use');
  }
});
