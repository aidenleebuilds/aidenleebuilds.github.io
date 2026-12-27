// Round 3, Phases B–C proof: the rooms behind the doors.
//
// Aiden's rules for them, on 2026-12-18: "new icons, each indicative of each of
// the content on the current one", "have charts to show most of the stuff and
// maybe only have like one or two sentences describing what it is", and hobbies
// left blank but still reachable.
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
      icon: !!a.querySelector('svg'),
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
  for (const page of ['projects.html', 'experience.html', 'about.html', 'hobbies.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.querySelectorAll('.panel')].map((p) => ({
        id: p.id,
        say: (p.querySelector('.panel-say')?.textContent ?? '').trim(),
        all: p.textContent.replace(/\\s+/g, ' ').trim().length,
      })))()`,
    });
    assert.ok(value.length > 0, `${page} has no panels`);
    for (const p of value) {
      assert.ok(sentences(p.say) <= 2,
        `${page} “${p.id}” says ${sentences(p.say)} sentences: ${p.say}`);
      assert.ok(p.all <= 520,
        `${page} “${p.id}” carries ${p.all} characters — that is a wall again`);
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

test('every counted figure is drawn, and its squares really count', async () => {
  const seen = new Set();
  for (const page of ['projects.html', 'experience.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.querySelectorAll('.fig')].map((f) => ({
        value: f.dataset.figure,
        squares: f.querySelectorAll('.sq').length,
        key: f.querySelector('.fig-key').textContent.trim(),
        label: f.querySelector('.fig-label').textContent.trim(),
      })))()`,
    });
    for (const f of value) {
      const fact = content.proof.find((p) => p.label === f.label);
      assert.ok(fact, `a figure labelled “${f.label}” is not one of the approved four`);
      assert.equal(f.value, fact.value, `“${f.label}” is drawn as ${f.value}, not ${fact.value}`);
      const per = Number(f.key.match(/= ([\d,]+)/)[1].replace(/,/g, ''));
      const stated = Number(String(fact.value).replace(/[k+,]/g, ''))
        * (String(fact.value).includes('k') ? 1000 : 1);
      assert.equal(f.squares * per, stated,
        `“${f.label}”: ${f.squares} squares x ${per} is ${f.squares * per}, but it claims ${fact.value}`);
      seen.add(fact.id);
    }
  }
  // Not every figure gets a plate — the experience page's figures block came
  // off on 2026-12-18 — but every figure that IS drawn has been checked against
  // its own key above, and round3-content proves each one still reaches a page.
  assert.deepEqual([...seen].sort(), ['audience', 'blood', 'views'],
    `the drawn figures are ${[...seen].sort().join(', ')}`);
});

test('the blood plate still shows whose 21 units those were', async () => {
  const { value } = await room('experience.html', {
    script: `(() => {
      const fig = [...document.querySelectorAll('.fig')]
        .find((f) => f.dataset.figure === '21');
      return { a: fig.querySelectorAll('.sq.is-a').length,
               b: fig.querySelectorAll('.sq.is-b').length,
               key: fig.querySelector('.fig-key').textContent };
    })()`,
  });
  assert.equal(value.a, 4, 'the 4 LatinX units are not drawn apart');
  assert.equal(value.b, 3, 'the 3 African American units are not drawn apart');
  assert.match(value.key, /LatinX/);
  assert.match(value.key, /African American/);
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

test('hobbies: one icon and one panel per thing Aiden actually listed', async () => {
  const { value } = await room('hobbies.html', {
    script: `(() => ({
      picks: [...document.querySelectorAll('.pick')].map((a) => ({
        name: a.querySelector('.pick-name').textContent.trim(),
        href: a.getAttribute('href'), icon: !!a.querySelector('svg') })),
      panels: [...document.querySelectorAll('.panel')].map((p) => ({
        id: p.id,
        title: p.querySelector('.panel-title').textContent.trim(),
        say: p.querySelector('.panel-say').textContent.trim(),
        list: [...p.querySelectorAll('.panel-list li')].map((li) => ({
          name: li.querySelector('.list-name').textContent.trim(),
          by: li.querySelector('.list-by').textContent.trim() })) })),
      back: !!document.querySelector('.home-link'),
      reach: document.querySelectorAll('.reach a').length,
      fake: /lorem|coming soon|still being written/i.test(document.body.textContent),
    }))()`,
  });

  assert.equal(value.picks.length, content.hobbies.length,
    `${value.picks.length} icons for ${content.hobbies.length} hobbies`);
  for (const [i, h] of content.hobbies.entries()) {
    assert.equal(value.picks[i].name, h.title);
    assert.equal(value.picks[i].href, `#${h.id}`);
    assert.ok(value.picks[i].icon, `“${h.title}” has no icon`);

    const panel = value.panels[i];
    assert.equal(panel.id, h.id, `the panels are out of order at “${h.title}”`);
    assert.equal(panel.title, h.title);
    assert.equal(panel.say, textOf(h.say), `“${h.title}” does not say what Aiden wrote`);
    assert.deepEqual(panel.list, (h.list ?? []).map((x) => ({ name: x.name, by: x.by })),
      `“${h.title}” lost or reordered its list`);
  }
  assert.ok(!value.fake, 'the room still says it is unwritten');
  assert.ok(value.back, 'no way back from hobbies');
  assert.equal(value.reach, 1, 'hobbies loses the LinkedIn mark');
});

test('every picture carries real alt text and stays inside its budget', async () => {
  for (const page of ['projects.html', 'about.html']) {
    const { value } = await room(page, {
      script: `(() => [...document.images].map((i) => ({
        src: new URL(i.src).pathname.slice(1), alt: i.alt })))()`,
    });
    for (const img of value) {
      assert.ok(img.alt && img.alt.length > 20, `${img.src} has no real alt text`);
      const { size } = await stat(join(ROOT, img.src));
      assert.ok(size <= 300 * 1024, `${img.src} is ${Math.round(size / 1024)}KB, over the 300KB budget`);
    }
  }
});

test('a plate inside a panel is drawn on arrival, not left waiting for a scroll', async () => {
  const { value } = await room('projects.html#mr-moneys', {
    script: `(async () => {
      await new Promise((r) => setTimeout(r, 900));
      const squares = [...document.querySelectorAll('#mr-moneys .sq')];
      const lit = squares.filter((s) => Number(getComputedStyle(s).opacity) > 0.9).length;
      return { total: squares.length, lit };
    })()`,
  });
  assert.ok(value.total > 0, 'the panel has no plate at all');
  assert.equal(value.lit, value.total,
    `${value.total - value.lit} of ${value.total} squares are still invisible`);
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

test('hobbies: a sentence holds one line on a desktop, not a paragraph break', async () => {
  for (const width of [1440, 1280]) {
    // ?nojs=1 leaves every panel open, so all five sentences are laid out and
    // measurable in one pass instead of only whichever tab happens to be up.
    const { value } = await room('hobbies.html?nojs=1', {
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
  for (const page of ['index.html', 'projects.html', 'experience.html', 'about.html', 'hobbies.html']) {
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
