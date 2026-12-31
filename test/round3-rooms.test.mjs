// Round 3, Phases B–C proof: the rooms behind the doors.
//
// Aiden's rules for them, on 2026-12-18: "new icons, each indicative of each of
// the content on the current one", "have charts to show most of the stuff and
// maybe only have like one or two sentences describing what it is". Hobbies was
// a room of its own until 2026-12-27, when Aiden folded it into About me; the
// hub is three doors now and the hobbies proof below reads the About page.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { stat } from 'node:fs/promises';

import { content, textOf } from '../content.js';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());
const room = (page, opts) => render(`${server.origin}/${page}`, opts);

const sentences = (s) => s.split(/[.!?](?=\s|$)/).map((x) => x.trim()).filter(Boolean).length;

test('projects: one icon per project, named, with a real mark', async () => {
  const { value } = await room('projects.html', {
    script: `(() => [...document.querySelectorAll('.pick')].map((a) => ({
      name: a.querySelector('.pick-name').textContent.trim(),
      href: a.getAttribute('href'),
      // Either the hand-drawn icon or, where the organisation has one, its
      // own mark — which is a masked element rather than an inline svg.
      icon: !!a.querySelector('svg, .is-logo'),
      tag: a.tagName,
    })))()`,
  });
  assert.equal(value.length, content.work.length,
    `${value.length} picks for ${content.work.length} projects`);
  for (const [i, w] of content.work.entries()) {
    assert.ok(value[i].icon, `“${w.title}” has no icon`);
    assert.equal(value[i].href, `#${w.id}`, `“${w.title}” does not point at its own panel`);
    assert.equal(value[i].name, w.shortTitle ?? w.title,
      `pick reads “${value[i].name}” for “${w.title}”`);
  }
});

test('projects: every panel is open, and picking one jumps to it', async () => {
  const { value } = await room('projects.html', {
    script: `(async () => {
      const picks = [...document.querySelectorAll('.pick')];
      const panels = [...document.querySelectorAll('.panel')];
      const shown = () => panels
        .filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id);
      const onArrival = shown();
      picks[2].click();
      await new Promise((r) => setTimeout(r, 900));
      const target = document.getElementById(picks[2].getAttribute('href').slice(1));
      return {
        onArrival,
        afterPicking: shown(),
        hash: location.hash,
        landedAt: Math.round(target.getBoundingClientRect().top),
        half: Math.round(innerHeight / 2),
        scrolled: Math.round(scrollY),
        current: picks.map((p) => p.getAttribute('aria-current')),
      };
    })()`,
  });
  assert.deepEqual(value.onArrival, content.work.map((w) => w.id),
    `a recruiter who never clicks sees ${JSON.stringify(value.onArrival)}`);
  assert.deepEqual(value.afterPicking, value.onArrival,
    'picking one project closed the others');
  assert.equal(value.hash, `#${content.work[2].id}`, 'the panel is not linkable');
  // The last panel cannot reach the very top — the page runs out of scroll
  // first — so what is asked is that picking carries it into the upper half.
  assert.ok(value.scrolled > 0, 'picking the third project scrolled nowhere');
  assert.ok(value.landedAt >= 0 && value.landedAt < value.half,
    `picking the third project left it at ${value.landedAt}px, below the halfway line`);
  assert.deepEqual(value.current, [null, null, 'true'],
    'the picks do not mark the panel being read');
});

test('projects: a link straight to one panel lands on that panel', async () => {
  const { value } = await render(`${server.origin}/projects.html#tedx`, {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 600));
      const target = document.getElementById('tedx');
      return {
        open: [...document.querySelectorAll('.panel')]
          .filter((p) => getComputedStyle(p).display !== 'none').map((p) => p.id),
        landedAt: Math.round(target.getBoundingClientRect().top),
        half: Math.round(innerHeight / 2),
      };
    })()`,
  });
  assert.deepEqual(value.open, content.work.map((w) => w.id),
    'a deep link closed the other panels');
  assert.ok(value.landedAt >= 0 && value.landedAt < value.half,
    `#tedx left the panel at ${value.landedAt}px, below the halfway line`);
});

test('projects: with JS off every panel is simply there', async () => {
  const { value } = await render(`${server.origin}/projects.html?nojs=1`, {
    script: `(() => ({
      open: [...document.querySelectorAll('.panel')]
        .filter((p) => getComputedStyle(p).display !== 'none').length,
      total: document.querySelectorAll('.panel').length,
    }))()`,
  });
  assert.equal(value.open, value.total,
    `${value.total - value.open} of ${value.total} panels are hidden behind a script that never ran`);
});

test('the prose is one or two sentences per thing, not a wall', async () => {
  // This guard is the dad's steer of 2026-12-26 made falsifiable: a panel may
  // not ask to be read before it can be used.
  //
  // On 2026-12-30 it was narrowed, deliberately, from "the text a panel
  // contains" to "the text a panel shows". A case folded into a shut <details>
  // is one line of summary until a reader asks for it, so it is not the wall
  // this exists to prevent. The narrowing is not a loophole: the exemption is
  // conditional on the fold being shut, which is asserted here, and the limit
  // on everything else is unchanged at 520 characters. A fold that shipped
  // open would fail this test, not escape it.
  for (const page of ['projects.html', 'experience.html', 'about.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.querySelectorAll('.panel')].map((p) => {
        const shown = p.cloneNode(true);
        shown.querySelectorAll('details:not([open]) .reason-body')
          .forEach((b) => b.remove());
        return {
          id: p.id,
          say: (p.querySelector('.panel-say')?.textContent ?? '').trim(),
          shown: shown.textContent.replace(/\\s+/g, ' ').trim().length,
          openFolds: p.querySelectorAll('details[open]').length,
          folds: p.querySelectorAll('details').length,
        };
      }))()`,
    });
    assert.ok(value.length > 0, `${page} has no panels`);
    for (const p of value) {
      assert.ok(sentences(p.say) <= 2,
        `${page} “${p.id}” says ${sentences(p.say)} sentences: ${p.say}`);
      assert.equal(p.openFolds, 0,
        `${page} “${p.id}” ships a fold already open, so its case is part of the wall`);
      assert.ok(p.shown <= 520,
        `${page} “${p.id}” shows ${p.shown} characters at rest — that is a wall again`);
    }
  }
});

test('the Spoka panel draws the pivot: the bet it dropped beside what shipped', async () => {
  const { value } = await room('projects.html', {
    script: `(() => {
      const fig = document.querySelector('#spoka .pivot');
      if (!fig) return { missing: true };
      return {
        steps: [...fig.querySelectorAll('.pivot-step')].map((s) => ({
          head: s.querySelector('.pivot-head').textContent.trim(),
          text: s.querySelector('.pivot-text').textContent.trim(),
          colour: getComputedStyle(s.querySelector('.pivot-text')).color,
        })),
      };
    })()`,
  });
  assert.ok(!value.missing, 'Spoka has no pivot — the one bold moment is not on the page');
  assert.equal(value.steps.length, 2, 'the pivot is not two states');
  assert.match(value.steps[0].text, /[Rr]eplace/, 'the abandoned bet is not stated');
  assert.match(value.steps[1].text, /companion|between sessions/,
    'what actually shipped is not stated');
  assert.notEqual(value.steps[0].colour, value.steps[1].colour,
    'the bet and the result are drawn the same — nothing moved');
});

// The squares came off on 2026-12-27: the number IS the figure now. So what
// has to hold is that the number on the page is the approved one, that it is
// set large enough to be the thing you see first, and that no square or key
// survives to describe a drawing that is no longer there.
test('every counted figure is its number, at the size of the claim', async () => {
  const seen = new Set();
  for (const page of ['projects.html', 'experience.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.querySelectorAll('.fig')].map((f) => ({
        value: f.dataset.figure,
        squares: f.querySelectorAll('.sq').length,
        keys: f.querySelectorAll('.fig-key').length,
        drawn: f.querySelector('.fig-value').textContent.trim(),
        size: parseFloat(getComputedStyle(f.querySelector('.fig-value')).fontSize),
        label: f.querySelector('.fig-label').textContent.trim(),
        note: f.querySelector('.fig-note')?.textContent.trim() ?? '',
      })))()`,
    });
    for (const f of value) {
      const fact = content.proof.find((p) => p.label === f.label);
      assert.ok(fact, `a figure labelled “${f.label}” is not one of the approved four`);
      assert.equal(f.value, fact.value, `“${f.label}” is drawn as ${f.value}, not ${fact.value}`);
      assert.equal(f.drawn, fact.value,
        `“${f.label}” prints ${f.drawn}, but the approved fact is ${fact.value}`);
      assert.equal(f.squares, 0, `“${f.label}” still draws ${f.squares} squares`);
      assert.equal(f.keys, 0,
        `“${f.label}” still prints a square key, with no squares to key`);
      assert.ok(f.size >= 56,
        `“${f.label}” is set at ${f.size}px — the number is meant to be read first`);
      // A note may say less than the approved note, never more.
      if (f.note) assert.equal(f.note, textOf(fact.note),
        `“${f.label}” notes “${f.note}”, which is not the approved note`);
      seen.add(fact.id);
    }
  }
  // Not every figure is drawn — the experience page's figures block came off on
  // 2026-12-18 — but round3-content proves each one still reaches a page.
  assert.deepEqual([...seen].sort(), ['audience', 'blood', 'views'],
    `the drawn figures are ${[...seen].sort().join(', ')}`);
});

// Four of the 21 units came from LatinX donors and three from African American
// donors, and that is the point of the drive. It was carried by two shades of
// square and a key; now that the squares are gone it has to be carried by the
// note, in words, or the figure says less than it used to.
test('the blood figure still shows whose 21 units those were', async () => {
  const { value } = await room('experience.html', {
    script: `(() => {
      const fig = [...document.querySelectorAll('.fig')]
        .find((f) => f.dataset.figure === '21');
      return { note: fig.querySelector('.fig-note')?.textContent ?? '' };
    })()`,
  });
  assert.match(value.note, /4\b/, 'the 4 LatinX units are not counted out');
  assert.match(value.note, /LatinX/);
  assert.match(value.note, /3\b/, 'the 3 African American units are not counted out');
  assert.match(value.note, /African American/);
});

test('about: two sentences, the portrait, the school, and the three words', async () => {
  const { value } = await room('about.html', {
    script: `(() => ({
      say: document.querySelector('.about-say').textContent.trim(),
      portrait: (() => { const i = document.querySelector('.portrait');
        return i && { alt: i.alt, w: i.naturalWidth || i.width }; })(),
      edu: document.querySelector('.about-edu')?.textContent.trim(),
      words: [...document.querySelectorAll('.word')].map((w) => ({
        word: w.querySelector('.word-name').textContent.trim(), icon: !!w.querySelector('svg') })),
    }))()`,
  });
  assert.ok(sentences(value.say) <= 2, `about says ${sentences(value.say)} sentences`);
  assert.ok(value.portrait, 'there is no portrait');
  assert.ok(value.portrait.alt.length > 20, 'the portrait has no real alt text');
  assert.match(value.edu, /Davis/);
  assert.match(value.edu, /2030/);
  assert.deepEqual(value.words.map((w) => w.word), content.about.guiding.map((g) => g.word));
  assert.ok(value.words.every((w) => w.icon), 'a guiding word has no icon');
});

test('about: the hobbies live here now, one panel per thing Aiden listed', async () => {
  const { value } = await room('about.html', {
    script: `(() => {
      const block = document.querySelector('.hobbies-block');
      return {
        heading: block?.querySelector('h2')?.textContent.trim() ?? null,
        panels: [...(block?.querySelectorAll('.panel') ?? [])].map((p) => ({
          id: p.id,
          title: p.querySelector('.panel-title').textContent.trim(),
          say: p.querySelector('.panel-say').textContent.trim(),
          icon: !!p.querySelector('svg'),
          list: [...p.querySelectorAll('.panel-list li')].map((li) => ({
            name: li.querySelector('.list-name').textContent.trim(),
            by: li.querySelector('.list-by').textContent.trim() })) })),
        // The hobbies sit below who he is, never above it.
        whoTop: document.getElementById('who').getBoundingClientRect().top + scrollY,
        blockTop: (block?.getBoundingClientRect().top ?? -1) + scrollY,
        back: !!document.querySelector('.home-link'),
        reach: document.querySelectorAll('.reach a').length,
        fake: /lorem|coming soon|still being written/i.test(document.body.textContent),
      };
    })()`,
  });

  assert.ok(value.heading, 'the About page has no hobbies block at all');
  assert.equal(value.panels.length, content.hobbies.length,
    `${value.panels.length} hobby panels for ${content.hobbies.length} hobbies`);
  for (const [i, h] of content.hobbies.entries()) {
    const panel = value.panels[i];
    assert.equal(panel.id, h.id, `the hobbies are out of order at “${h.title}”`);
    assert.equal(panel.title, h.title);
    assert.ok(panel.icon, `“${h.title}” lost its icon on the way to About me`);
    assert.equal(panel.say, textOf(h.say), `“${h.title}” does not say what Aiden wrote`);
    assert.deepEqual(panel.list, (h.list ?? []).map((x) => ({ name: x.name, by: x.by })),
      `“${h.title}” lost or reordered its list`);
  }
  assert.ok(value.blockTop > value.whoTop, 'the hobbies sit above who he is');
  assert.ok(!value.fake, 'the block still says it is unwritten');
  assert.ok(value.back, 'no way back from About me');
  assert.equal(value.reach, 1, 'About me loses the LinkedIn mark');
});

test('the hobbies room is gone, and its old URL still lands somewhere real', async () => {
  // hobbies.html was live from 2026-12-18 to 2026-12-27. Deleting it outright
  // would 404 anyone holding the link, so it stays as a redirect to its
  // content's new home rather than as a room.
  const res = await fetch(`${server.origin}/hobbies.html`);
  assert.equal(res.status, 200, 'the old hobbies URL is a 404 for anyone who kept it');
  const html = await res.text();
  assert.match(html, /about\.html/, 'the old hobbies URL does not point at About me');
  assert.ok(!/class="picks"/.test(html), 'hobbies.html is still rendering a whole room');
});

test('every picture carries real alt text and stays inside its budget', async () => {
  for (const page of ['projects.html', 'about.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.images].map((i) => ({
        src: new URL(i.src).pathname.slice(1), alt: i.alt,
        // A brand mark is the one picture whose alt is SHORTER than a
        // sentence and still right: "TEDx" is what it says, and padding that
        // out to twenty characters would be describing a logo to someone who
        // only needs to know whose it is.
        mark: i.classList.contains('hobby-mark'),
        // A second drawing of something the page has already described —
        // Mr. Money's hover face — is decoration, and the contract for
        // decoration is an empty alt AND aria-hidden, together. Describing it
        // again would make a screen reader announce the same mascot twice.
        decorative: i.alt === '' && i.getAttribute('aria-hidden') === 'true' })))()`,
    });
    for (const img of value) {
      if (img.decorative) continue;
      const floor = img.mark ? 3 : 20;
      assert.ok(img.alt && img.alt.length > floor, `${img.src} has no real alt text`);
      const { size } = await stat(join(ROOT, img.src));
      assert.ok(size <= 300 * 1024, `${img.src} is ${Math.round(size / 1024)}KB, over the 300KB budget`);
    }
  }
});

test('a figure inside a panel is there on arrival, not left waiting for a scroll', async () => {
  const { value } = await room('projects.html#mr-moneys', {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 900));
      const fig = document.querySelector('#mr-moneys .fig');
      if (!fig) return { missing: true };
      const v = fig.querySelector('.fig-value');
      const box = v.getBoundingClientRect();
      return {
        text: v.textContent.trim(),
        opacity: Number(getComputedStyle(fig).opacity),
        width: Math.round(box.width), height: Math.round(box.height),
      };
    })()`,
  });
  assert.ok(!value.missing, 'the panel has no figure at all');
  assert.ok(value.opacity > 0.9,
    `the figure arrived at ${value.opacity} opacity — it is waiting for a scroll`);
  assert.ok(value.width > 0 && value.height > 0, 'the figure takes up no space');
  assert.equal(value.text, '25k+', `the panel's figure reads “${value.text}”`);
});

test('about: the words run the full measure, ending where their rule ends', async () => {
  const { value } = await room('about.html', {
    width: 1440,
    script: `(async () => {
      await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
      const row = document.querySelector('.words').getBoundingClientRect();
      const rule = document.querySelector('.words-block .figures-head').getBoundingClientRect();
      const boxes = [...document.querySelectorAll('.word')]
        .map((w) => Math.round(w.getBoundingClientRect().width));
      return { rowRight: Math.round(row.right), ruleRight: Math.round(rule.right),
               rowLeft: Math.round(row.left), ruleLeft: Math.round(rule.left), boxes };
    })()`,
  });
  assert.ok(Math.abs(value.rowRight - value.ruleRight) <= 1,
    `the words stop at ${value.rowRight}px but their rule runs to ${value.ruleRight}px`);
  assert.equal(value.rowLeft, value.ruleLeft, 'the words do not start where their rule starts');
  const [min, max] = [Math.min(...value.boxes), Math.max(...value.boxes)];
  assert.ok(max - min <= 1, `the boxes are uneven: ${value.boxes.join(', ')}`);
});

test('about: a hobby sentence holds one line on a desktop, not a paragraph break', async () => {
  for (const width of [1440, 1280]) {
    // ?nojs=1 leaves every panel open, so all five sentences are laid out and
    // measurable in one pass instead of only whichever tab happens to be up.
    const { value } = await room('about.html?nojs=1', {
      width,
      script: `(async () => {
        await document.fonts.ready;
        return [...document.querySelectorAll('.panel-say')].map((p) => ({
          id: p.closest('.panel').id,
          lines: Math.round(p.getBoundingClientRect().height
            / parseFloat(getComputedStyle(p).lineHeight)),
          text: p.textContent.trim().slice(0, 40),
        }));
      })()`,
    });
    for (const p of value) {
      assert.equal(p.lines, 1,
        `at ${width}px “${p.id}” runs to ${p.lines} lines: ${p.text}…`);
    }
  }
});

// PRODUCT.md, principle 5: "Every section ends pointing at the same door:
// email him." It is the one action the site is measured by, so every page has
// to end on it — and it has to still be there when no script runs.
test('every page ends on the one action, script or no script', async () => {
  for (const page of ['index.html', 'projects.html', 'experience.html', 'about.html']) {
    for (const suffix of ['', '?nojs=1']) {
      const { value } = await room(`${page}${suffix}`, {
        script: `(() => {
          const cta = document.querySelector('.cta');
          if (!cta) return { missing: true };
          const foot = document.querySelector('.reach');
          const main = document.querySelector('main');
          const top = (el) => el.getBoundingClientRect().top + scrollY;
          const r = cta.getBoundingClientRect();
          return {
            href: cta.getAttribute('href'),
            text: cta.textContent.trim(),
            h: Math.round(r.height),
            afterContent: top(cta) >= main.getBoundingClientRect().bottom + scrollY - 1,
            beforeFoot: top(cta) < top(foot),
            note: (document.querySelector('.cta-note') || {}).textContent?.trim(),
          };
        })()`,
      });
      const where = `${page}${suffix}`;
      assert.ok(!value.missing, `${where} ends on nothing — the one action is absent`);
      assert.equal(value.href, `mailto:${content.meta.email}`, `${where}: the button does not open an email`);
      assert.equal(value.text, content.home.cta.label, `${where}: the button is unlabelled or renamed`);
      assert.ok(value.h >= 44, `${where}: the button is ${value.h}px tall, under the 44px minimum`);
      assert.ok(value.afterContent, `${where}: the button sits inside the content, not after it`);
      assert.ok(value.beforeFoot, `${where}: the button has fallen below the footer`);
      assert.equal(value.note, content.meta.email, `${where}: the address is not printed under the button`);
    }
  }
});
