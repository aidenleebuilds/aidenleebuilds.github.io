// Round 4, the swing: the thinking reaches the page.
//
// BRIEF.md has asked since round 1 for each project to be written the way a
// consultant writes one — answer first, then the problem, the approach, how he
// thought about it, the impact — and PRODUCT.md calls that reasoning the whole
// differentiator: "demonstrated analytical thinking on genuine ventures". All
// five fields have been in content.js since round 1 and none of them were
// rendered anywhere. Fifteen paragraphs of his own reasoning, approved, unseen.
//
// The constraint they have to live inside is round 3's steer, taken from
// Aiden's dad: nothing on the page may ask to be read before the page can be
// used. So the case is folded. These tests hold both halves of that — the words
// are really there, and a reader in a hurry is really not made to read them.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf } from '../content.js';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());

const SPEC = content.headings.reason;

test('every project carries its case, in the order a consultant writes one', async () => {
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(() => [...document.querySelectorAll('.panel')].map((p) => {
      const d = p.querySelector('.reason');
      return {
        id: p.id,
        has: !!d,
        tag: d?.tagName,
        openByDefault: d?.hasAttribute('open') ?? null,
        summary: d?.querySelector('summary')?.textContent.trim(),
        heads: [...(d?.querySelectorAll('.reason-head') ?? [])].map((h) => h.textContent.trim()),
        says: [...(d?.querySelectorAll('.reason-say') ?? [])].map((s) => s.textContent.trim()),
      };
    }))()`,
  });

  assert.equal(value.length, content.work.length,
    `${value.length} panels for ${content.work.length} projects`);

  for (const panel of value) {
    const item = content.work.find((w) => w.id === panel.id);
    assert.ok(item, `a panel appeared with no project behind it: ${panel.id}`);

    assert.ok(panel.has, `“${item.title}” still has no case on the page`);
    assert.equal(panel.tag, 'DETAILS',
      `“${item.title}” builds its fold out of a ${panel.tag} — a <details> opens with no script, `
      + 'and anything else does not');

    const expected = SPEC.parts.filter((p) => item[p.key]);
    assert.deepEqual(panel.heads, expected.map((p) => p.title),
      `“${item.title}” does not run problem → approach → thinking → impact`);
    assert.deepEqual(panel.says, expected.map((p) => textOf(item[p.key])),
      `“${item.title}” has drifted from the words in content.js`);
  }
});

test('nothing is asked of a reader in a hurry: every case is folded shut', async () => {
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const out = [];
      for (const d of document.querySelectorAll('.reason')) {
        const s = d.querySelector('summary');
        const body = d.querySelector('.reason-body');
        const r = s.getBoundingClientRect();
        out.push({
          open: d.open,
          // Shut, the whole thing must cost about one line of the page.
          foldedHeight: Math.round(d.getBoundingClientRect().height),
          summaryH: Math.round(r.height), summaryW: Math.round(r.width),
          // Chrome gives a shut fold's body a box of its own that it then
          // skips, so the honest measure is whether it adds anything to the
          // fold: shut, the whole <details> must be its summary and no more.
          bodyAdds: Math.round(d.getBoundingClientRect().height - r.height),
          bodyVisible: body.checkVisibility
            ? body.checkVisibility({ contentVisibilityAuto: true,
                                     visibilityProperty: true }) : null,
          marker: getComputedStyle(s).listStyleType,
        });
      }
      return out;
    })()`,
  });

  assert.equal(value.length, 3, `expected three folds, found ${value.length}`);
  for (const d of value) {
    assert.equal(d.open, false, 'a case is open before anyone asked for it');
    assert.ok(d.bodyAdds <= 2,
      `a shut fold adds ${d.bodyAdds}px beyond its summary — the case is not really folded`);
    assert.notEqual(d.bodyVisible, true, 'the case is on screen before anyone asked for it');
    assert.ok(d.foldedHeight <= 56,
      `shut, the fold costs ${d.foldedHeight}px — more than the one line it is meant to be`);
    assert.ok(d.summaryH >= 44 && d.summaryW >= 44,
      `the control is ${d.summaryW}x${d.summaryH}px, under the 44px touch target`);
    assert.equal(d.marker, 'none', 'the browser’s own triangle is still showing');
  }
});

test('it opens, and it opens without a script', async () => {
  // <details> is the whole reason this works with scripting off, so the test
  // runs with scripting off and clicks it anyway.
  // The probe is deliberately synchronous. With script execution disabled a
  // promise never settles, so an async probe hangs here instead of failing.
  const { value } = await render(`${server.origin}/projects.html?nojs=1`, {
    js: false,
    script: `(() => {
      const d = document.querySelector('#spoka .reason');
      const body = d.querySelector('.reason-body');
      const summaryH = d.querySelector('summary').getBoundingClientRect().height;
      const shut = d.getBoundingClientRect().height - summaryH;
      d.querySelector('summary').click();
      const open = body.getBoundingClientRect().height;   // forces layout
      return { shut: Math.round(shut), open: Math.round(open), isOpen: d.open };
    })()`,
  });

  assert.ok(value.shut <= 2, `the fold had ${value.shut}px of body while it was shut`);
  assert.ok(value.isOpen, 'the fold did not open with no script running');
  assert.ok(value.open > 150,
    `opened, the case is only ${value.open}px tall — it did not really open`);
});

test('the words of the case are in the page itself, script or no script', async () => {
  const { html } = await render(`${server.origin}/projects.html?nojs=1`, { js: false });
  for (const item of content.work) {
    for (const part of SPEC.parts) {
      if (!item[part.key]) continue;
      // Compare on a distinctive run of the text; the full paragraph carries
      // punctuation that is escaped differently in the markup.
      const probe = textOf(item[part.key]).split(' ').slice(0, 6).join(' ');
      assert.ok(html.includes(probe),
        `“${item.title}” → ${part.key} is missing from the no-script page`);
    }
  }
});

test('the answer is not told twice', async () => {
  // Every project has an `answer` in content.js and it is deliberately not a
  // part of the fold: the panel already is the answer — the short line and the
  // counted figure say it before anything else on the screen. This test exists
  // so that a later pass does not "fix" the omission and put it back.
  assert.ok(!SPEC.parts.some((p) => p.key === 'answer'),
    'the answer has been added to the fold, where the panel above already says it');

  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(() => [...document.querySelectorAll('.reason-say')].map((s) => s.textContent.trim()))()`,
  });
  for (const item of content.work) {
    assert.ok(!value.includes(textOf(item.answer)),
      `“${item.title}” prints its answer inside the fold as well as above it`);
  }
});

test('opening a case moves nothing and animates no height', async () => {
  // A height animation is the one thing that would make this feel slow, and it
  // is the thing a disclosure is most often built with.
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const d = document.querySelector('#spoka .reason');
      const body = d.querySelector('.reason-body');
      const cs = getComputedStyle(body);
      d.open = true;
      await new Promise((r) => setTimeout(r, 60));
      return { props: cs.transitionProperty, dur: cs.transitionDuration,
               running: document.getAnimations()
                 .filter((a) => a.effect?.target === body).length };
    })()`,
  });

  // `transition-property` is `all` by default, so the honest check is the
  // duration: nothing is transitioning if nothing has been given a time.
  assert.equal(parseFloat(value.dur), 0,
    `the case transitions ${value.props} over ${value.dur} — opening a fold by `
    + 'animating its height is the one thing that would make this feel slow');
  assert.equal(value.running, 0, 'the case is animating as it opens');
});

test('the mark says which way the fold goes, and the keyboard can see the control', async () => {
  const { value } = await render(`${server.origin}/projects.html`, {
    script: `(async () => {
      await document.fonts.ready;
      const d = document.querySelector('#spoka .reason');
      const upright = d.querySelector('.mark-upright');
      const shut = getComputedStyle(upright).opacity;
      d.open = true;
      await new Promise((r) => setTimeout(r, 40));
      const open = getComputedStyle(upright).opacity;
      const s = d.querySelector('summary');
      s.focus();
      // getComputedStyle's second argument is for pseudo-ELEMENTS; a
      // pseudo-class like :focus-visible resolves in the cascade, so read the
      // element's own style once it actually holds focus.
      const f = getComputedStyle(s);
      return { shut, open, focusable: document.activeElement === s,
               outline: f.outlineWidth, style: f.outlineStyle, offset: f.outlineOffset };
    })()`,
  });

  assert.equal(Number(value.shut), 1, 'the mark is not a plus while the fold is shut');
  assert.equal(Number(value.open), 0, 'the mark is still a plus once the fold is open');
  assert.ok(value.focusable, 'the fold cannot be reached by keyboard');
  assert.ok(parseFloat(value.outline) >= 2 && value.style !== 'none',
    `focus draws a ${value.outline} ${value.style} outline — a keyboard reader `
    + 'cannot see where they are');
});
