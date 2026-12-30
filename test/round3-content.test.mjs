// Round 3 proof: the content contract, across all five pages.
//
// BRIEF.md's hard rules, made falsifiable: content.js is the only source of
// words, the committed HTML never drifts from it, only approved facts ship,
// email is the one primary action, no phone number, and nothing is fetched
// from anyone else's server.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf, isDraft } from '../content.js';
import { PAGES, unitOf } from '../tools/sync.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = Object.keys(PAGES);
let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());

const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#8594;/g, '→')
  .replace(/&#8592;/g, '←').replace(/&#215;/g, '×');

test('every page on disk is exactly what sync.mjs generates — no drift', async () => {
  for (const [file, render] of Object.entries(PAGES)) {
    const onDisk = await readFile(join(ROOT, file), 'utf8');
    assert.equal(onDisk, render(content),
      `${file} has been hand-edited, or content.js changed without \`npm run sync\``);
  }
});

test('every approved fact reaches a page, with scripting unavailable', async () => {
  let all = '';
  for (const file of FILES) {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    all += unescape(html);
  }

  const must = [
    content.meta.name, content.meta.email, content.meta.education.school,
    String(content.meta.education.classOf), content.meta.education.degree,
    ...content.home.statements,
    ...content.intro.words,
    // Each figure must reach a page as its value and as the unit that value
    // counts. The front strip sets the two in separate elements so the number
    // can be large — so they are checked as the two pieces they are, split by
    // the same function that renders them. The full label is only required
    // where a figure is actually drawn; round3-rooms checks those.
    ...content.proof.flatMap((p) => [p.value, unitOf(p)]),
    ...content.work.flatMap((w) => [w.title, w.context, w.dates, textOf(w.short)]),
    ...content.experience.flatMap((e) => [e.org, e.dates, textOf(e.detail)]),
    ...content.alsoBuilding.flatMap((b) => [b.name, textOf(b.detail)]),
    ...content.hobbies.flatMap((h) => [h.title, textOf(h.say),
      ...(h.list ?? []).flatMap((x) => [x.name, x.by])]),
    // `about.closing` was here until 2026-12-29. Its last clause became the
    // slogan at the top of About me — which this list already checks, through
    // content.pages below — and the sentence itself came off the page.
    textOf(content.about.paragraph),
    ...content.about.guiding.map((g) => g.word),
    ...Object.values(content.pages).map((p) => textOf(p.lead)),
  ];
  for (const fact of must) {
    assert.ok(all.includes(fact),
      `an approved fact never reaches any page: “${String(fact).slice(0, 60)}”`);
  }
});

test('a shortened figure never claims more than the fact it came from', async () => {
  // The front page carries each figure as a chip. A chip may say less than the
  // approved fact, never more, so no number grows on the way to the page.
  for (const fact of content.proof) {
    const full = `${fact.value} ${textOf(fact.label)}`.toLowerCase();
    for (const word of fact.chip.toLowerCase().split(/\s+/)) {
      assert.ok(full.includes(word),
        `the chip “${fact.chip}” says “${word}”, which is not in “${full}”`);
    }
  }
});

test('the Spoka pivot — the one bold moment — survives with no JS', async () => {
  const { html } = await render(`${server.origin}/projects.html?nojs=1`, { js: false });
  const page = unescape(html);
  const c = content.work.find((w) => w.id === 'spoka').chart;
  for (const part of [c.fromHead, c.from, c.toHead, c.to]) {
    assert.ok(page.includes(part), `the pivot loses “${part.slice(0, 40)}” without JS`);
  }
});

test('email is the only primary action, and no phone number ships anywhere', async () => {
  for (const file of FILES) {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    const mails = [...html.matchAll(/href="mailto:([^"]+)"/g)].map((m) => m[1]);
    assert.ok(mails.length >= 1, `${file} offers no way to email him`);
    for (const m of mails) {
      assert.equal(m, content.meta.email, `${file} points at ${m}`);
    }
    assert.ok(!/href="tel:/.test(html), `${file} ships a phone link`);
    const text = html.replace(/<[^>]+>/g, ' ');
    assert.ok(!/\b\(?\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/.test(text),
      `${file} has what looks like a phone number in its text`);
  }
});

test('the site links only where it was given permission to', async () => {
  // Every outside link is derived from content.js, never written down twice —
  // so the check keeps its teeth: a link that appears on a page without an
  // approved fact behind it still fails, however it got there.
  const things = [...content.work, ...content.experience];
  const allowed = new Set([
    `mailto:${content.meta.email}`,
    content.meta.linkedin,
    ...things.filter((t) => t.link).map((t) => t.link.href),
    // A still that plays in the page is still a link to the talk with no JS.
    ...content.work.filter((w) => w.media?.video)
      .map((w) => `https://www.youtube.com/watch?v=${w.media.video.id}`),
    // The screenshot of a real post links to the real post.
    ...things.filter((t) => t.media?.href).map((t) => t.media.href),
    // A trio cell may be an episode.
    ...things.flatMap((t) => (Array.isArray(t.chart) ? t.chart : [t.chart]))
      .filter((c) => c?.kind === 'trio')
      .flatMap((c) => c.items.map((i) => i.href).filter(Boolean)),
    ...content.contact.links.map((l) => l.href),
  ]);
  const internal = new Set([...FILES, '#main', content.meta.resume.src,
    ...content.work.map((w) => `#${w.id}`),
    ...content.experience.map((e) => `#${e.id}`),
    ...content.hobbies.map((h) => `#${h.id}`),
    ...content.hobbies.filter((h) => h.file).map((h) => h.file.src), '#who']);
  for (const file of FILES) {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    for (const [, href] of html.matchAll(/<a[^>]+href="([^"]+)"/g)) {
      assert.ok(allowed.has(href) || internal.has(href),
        `${file} links somewhere nobody approved: ${href}`);
    }
  }
});

// A resume link that 404s is worse than no resume link: the reader has already
// decided to ask for it. The file has to be there, be a PDF, and stay the one
// page it claims to be in the note beside it.
test('the resume is actually there, and is the PDF the link promises', async () => {
  const { src, as, note } = content.meta.resume;
  const res = await fetch(`${server.origin}/${src}`);
  assert.equal(res.status, 200, `the resume link points at ${src}, which is not served`);
  assert.match(res.headers.get('content-type'), /pdf/, `${src} is not served as a PDF`);
  const body = Buffer.from(await res.arrayBuffer());
  assert.equal(body.subarray(0, 5).toString(), '%PDF-', `${src} is not a PDF`);
  assert.ok(body.length < 2 * 1024 * 1024, `the resume is ${Math.round(body.length / 1024)}KB`);
  const pages = (body.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  assert.equal(pages, 1, `the note says “${note}” but the PDF has ${pages} pages`);
  assert.ok(/\.pdf$/i.test(as) && as.toLowerCase().includes('resume'),
    `the download lands as “${as}”, which does not say what it is`);
});

test('every link that leaves the site opens safely in a new tab', async () => {
  for (const file of FILES) {
    const { value } = await render(`${server.origin}/${file}`, {
      script: `(() => [...document.querySelectorAll('a[href^="http"]')].map((a) => ({
        href: a.getAttribute('href'), target: a.target, rel: a.rel,
        name: (a.getAttribute('aria-label') || a.textContent).trim().slice(0, 30) })))()`,
    });
    for (const a of value) {
      assert.equal(a.target, '_blank', `“${a.name}” on ${file} navigates away from the site`);
      assert.match(a.rel, /noopener/, `“${a.name}” on ${file} opens without noopener`);
    }
  }
});

test('headings step down one level at a time on every page', async () => {
  for (const file of FILES) {
    const { value } = await render(`${server.origin}/${file}`, {
      script: `(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
        .filter((h) => !h.closest('[hidden]'))
        .map((h) => ({ level: Number(h.tagName[1]),
                       text: h.textContent.replace(/\\s+/g, ' ').trim().slice(0, 40) })))()`,
    });
    assert.equal(value.filter((h) => h.level === 1).length, 1,
      `${file} has ${value.filter((h) => h.level === 1).length} first-level headings`);
    let last = 0;
    for (const h of value) {
      assert.ok(h.level <= last + 1,
        `${file} jumps from h${last} to h${h.level} at “${h.text}”`);
      last = h.level;
    }
  }
});

test('with no JS the site is a plain readable column, and JS adds no words', async () => {
  for (const file of FILES) {
    const words = (html) => unescape(html.replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    const { html: off } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    const { html: on } = await render(`${server.origin}/${file}`, {
      script: `(async () => { document.querySelector('.intro-skip')?.click();
        await new Promise((r) => setTimeout(r, 80)); })()`,
    });
    const extra = words(on).split(' ').filter((w) => !words(off).includes(w));
    assert.deepEqual(extra, [], `${file}: JS put words on the page that are not in the HTML`);
  }
});

test('nothing is fetched from anyone else’s server', async () => {
  for (const file of FILES) {
    const { value } = await render(`${server.origin}/${file}`, {
      script: `(async () => { await document.fonts.ready;
        await new Promise((r) => setTimeout(r, 300));
        return performance.getEntriesByType('resource')
          .map((e) => e.name).filter((n) => !n.startsWith(location.origin)); })()`,
    });
    assert.deepEqual(value, [], `${file} reaches out to a third party`);
  }
});

test('the self-hosted font stays small enough to be worth it', async () => {
  const { size } = await stat(join(ROOT, 'assets/fonts/big-shoulders-display-latin.woff2'));
  assert.ok(size <= 40 * 1024, `the display face is ${Math.round(size / 1024)}KB`);
});

test('no page carries an unapproved draft, and every draft would be visible', async () => {
  const drafted = [];
  const walk = (node, path = '') => {
    if (isDraft(node)) { drafted.push(path); return; }
    if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk(content);
  assert.deepEqual(drafted, [], `still unapproved: ${drafted.join(', ')}`);
});

// Both rooms run reverse-chronological, newest first — Aiden's ask on
// 2026-12-28, matching the order on his one-pager. The point of testing it
// rather than trusting the array is that the next thing he adds lands in the
// right place or fails loudly.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug',
                'Sep', 'Oct', 'Nov', 'Dec'];

for (const [room, list, file] of [
  ['experience', content.experience, 'experience.html'],
  ['projects', content.work, 'projects.html'],
]) {
  test(`${room} runs newest first, and every entry says when it started`, () => {
    const seen = [];
    for (const item of list) {
      const name = item.org ?? item.title;
      assert.match(item.started ?? '', /^\d{4}-(0[1-9]|1[0-2])$/,
        `${name} has no month it started, so nothing can order it`);
      // The sort key has to agree with the dates the page actually prints, in
      // every shape they come in: a run of months, a lone month, and the blood
      // drive's single day.
      const [, mon, year] = item.dates.match(/^([A-Z][a-z]{2})\.?(?: \d{1,2},)? (\d{4})/) ?? [];
      assert.ok(year, `${name}'s dates “${item.dates}” are not a shape the key can be checked against`);
      const month = String(MONTHS.indexOf(mon) + 1).padStart(2, '0');
      assert.equal(item.started, `${year}-${month}`,
        `${name} starts “${item.dates}” but is keyed ${item.started}`);
      seen.push(item.started);
    }
    assert.deepEqual(seen, [...seen].sort().reverse(),
      `${room} is out of order: ${seen.join(' then ')}`);
  });

  test(`the ${room} page prints them in that same order`, async () => {
    const { html } = await render(`${server.origin}/${file}?nojs=1`, { js: false });
    const panels = [...html.matchAll(/<article class="panel" id="([^"]+)"/g)].map((m) => m[1]);
    const picks = [...html.matchAll(/<a class="pick" href="#([^"]+)"/g)].map((m) => m[1]);
    const want = list.map((item) => item.id);
    assert.deepEqual(panels, want, 'the panels are not in content order');
    assert.deepEqual(picks, want, 'the picks row disagrees with the panels below it');
  });
}
