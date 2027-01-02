// Round 3 proof: what a stranger sees before they ever reach the page, and
// what they see when they arrive somewhere that is not a page at all.
//
// Aiden's way of using this site is to send the link — a LinkedIn message, an
// email, an application. The unfurled card is therefore the real first
// viewport, and it is the only one he cannot fix after the fact: a scraper
// reads the tags once and caches them. The 404 is the other end of the same
// idea. GitHub Pages hands /404.html back for ANY unknown path, still showing
// the path that was asked for, so every URL on it has to be root-absolute or
// the page arrives unstyled and with no way back.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf } from '../content.js';
import { PAGES, REDIRECTS, EXTRAS, SITE, SHARE_CARDS } from '../tools/sync.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The board's own colour, as the page reports it, in r/g/b. */
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** A ground is right when it IS the board, and the board is genuinely dark.
    This used to assert blackness outright; the board went blue on
    2027-01-01, and a card that stayed black would have been the drift the
    check existed to catch. */
function assertOnTheBoard(value, what) {
  const got = value.ground.match(/\d+/g).slice(0, 3).map(Number);
  assert.match(value.board, /^#[0-9a-fA-F]{6}$/, `${what}: no --board token to match`);
  assert.deepEqual(got, rgbOf(value.board),
    `${what} is ${value.ground}, but the board is ${value.board}`);
  assert.ok(got.reduce((a, b) => a + b, 0) / 3 < 90,
    `${what} is ${value.ground} — too light to be this board`);
}

let server;
before(async () => { server = await serve(0, ROOT); });
after(() => server?.close());

// The live origin. Social scrapers never see a relative URL, so this is part of
// the contract and not an implementation detail.
const ORIGIN = 'https://aidenleebuilds.github.io';
const FILES = Object.keys(PAGES);

const metaOf = (html) => {
  const tags = {};
  for (const m of html.matchAll(/<meta\s+(?:property|name)="([^"]+)"\s+content="([^"]*)"/g)) {
    tags[m[1]] = m[2];
  }
  const canon = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
  return { tags, canonical: canon?.[1] ?? null };
};
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#8217;/g, '’')
  .replace(/&#8212;/g, '—').replace(/&#8594;/g, '→');

test('every page carries a card a stranger can read before they click', async () => {
  for (const file of FILES) {
    const html = await readFile(join(ROOT, file), 'utf8');
    const { tags, canonical } = metaOf(html);
    const where = `${file}`;

    for (const key of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type',
                       'og:site_name', 'og:image:alt', 'twitter:card']) {
      assert.ok(tags[key] && tags[key].trim(), `${where} has no ${key}`);
    }

    assert.equal(tags['og:type'], 'website', `${where} og:type`);
    assert.equal(tags['og:site_name'], content.meta.name, `${where} og:site_name`);
    assert.equal(tags['twitter:card'], 'summary_large_image',
      `${where} twitter:card is “${tags['twitter:card']}” — a small card wastes the image`);

    // The description a scraper shows must be the one the page already makes.
    // Two sources of truth drift, and only one of them is visible in a browser.
    assert.equal(tags['og:description'], tags.description,
      `${where} tells a scraper something different from its own meta description`);

    // Absolute, or the scraper resolves it against its own host and gets nothing.
    for (const key of ['og:image', 'og:url']) {
      assert.ok(tags[key].startsWith(`${ORIGIN}/`),
        `${where} ${key} is “${tags[key]}” — a scraper cannot resolve that`);
    }
    assert.equal(tags['og:url'], canonical, `${where} og:url and canonical disagree`);

    // The front page is the site; a room is a page within it.
    const expected = file === 'index.html' ? `${ORIGIN}/` : `${ORIGIN}/${file}`;
    assert.equal(canonical, expected, `${where} canonical`);

    assert.equal(tags['og:image:width'], '1200', `${where} og:image:width`);
    assert.equal(tags['og:image:height'], '630', `${where} og:image:height`);

    // LinkedIn cuts a title around here, and a cut title reads as a broken one.
    assert.ok(tags['og:title'].length <= 70,
      `${where} og:title is ${tags['og:title'].length} chars — it will be cut`);
    assert.match(unescape(tags['og:title']), new RegExp(content.meta.name),
      `${where} og:title does not say his name: “${tags['og:title']}”`);
  }
});

test('each page’s card is about that page, not the same card four times', async () => {
  const seen = new Map();
  for (const file of FILES) {
    const { tags } = metaOf(await readFile(join(ROOT, file), 'utf8'));
    for (const key of ['og:title', 'og:description']) {
      const prior = seen.get(`${key}::${tags[key]}`);
      assert.ok(!prior,
        `${file} and ${prior} share the same ${key} — sharing one is sharing the other`);
      seen.set(`${key}::${tags[key]}`, file);
    }
  }
});

// PNG: width and height are the two big-endian 32-bit words of the IHDR, so
// the shape is read out of the file rather than taken on trust.
const pngFacts = async (file) => {
  const buf = await readFile(file);
  return { png: buf.subarray(1, 4).toString('ascii') === 'PNG',
           w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), bytes: buf.length };
};

test('every card a page points at exists, is the shape scrapers crop to, and is light', async () => {
  const images = new Set();
  for (const file of FILES) {
    const { tags } = metaOf(await readFile(join(ROOT, file), 'utf8'));
    images.add(tags['og:image'].slice(`${ORIGIN}/`.length));
  }
  assert.ok(images.size > 0, 'no page points at a card at all');

  for (const rel of images) {
    const path = join(ROOT, rel);
    assert.ok(await stat(path).catch(() => null),
      `a page's og:image points at ${rel}, which is not in the repo`);
    const { png, w, h, bytes } = await pngFacts(path);
    assert.ok(png, `${rel} is not a PNG`);
    assert.equal(w, 1200, `${rel} is ${w}px wide, not 1200`);
    assert.equal(h, 630, `${rel} is ${h}px tall, not 630`);
    assert.ok(bytes <= 300 * 1024,
      `${rel} is ${Math.round(bytes / 1024)}K — too heavy for a preview nobody asked for`);
  }
});

test('every card declared in sync.mjs has actually been shot', async () => {
  // The images are generated, so the way they go wrong is that someone edits a
  // card and forgets to re-run `node tools/card.mjs`.
  for (const { source, image } of SHARE_CARDS) {
    assert.ok(await stat(join(ROOT, source)).catch(() => null), `${source} is missing`);
    assert.ok(await stat(join(ROOT, image)).catch(() => null),
      `${source} has never been shot to ${image}`);
  }
});

test('Projects carries its own card, and the rest share the hub’s on purpose', async () => {
  const imageOf = async (file) =>
    metaOf(await readFile(join(ROOT, file), 'utf8')).tags['og:image'];

  const hub = await imageOf('index.html');
  const projects = await imageOf('projects.html');
  assert.notEqual(projects, hub,
    'Projects still unfurls as the hub card — its own figure is not being shown');

  // The other two share the hub card deliberately: a card that only named its
  // page would say less than the hub card already does. If one of them ever
  // earns its own, this is the line to change.
  for (const file of ['experience.html', 'about.html']) {
    assert.equal(await imageOf(file), hub, `${file} has quietly acquired its own card`);
  }
});

test('the Projects card draws the figure rather than naming the page', async () => {
  const fig = content.proof.find((f) => f.id === 'views');
  const { value } = await render(`${server.origin}/share-card-projects.html`, {
    width: 1200, height: 630,
    script: `(async () => {
      await document.fonts.ready;
      return { text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
               squares: document.querySelectorAll('.plate-mark .sq').length,
               cols: getComputedStyle(document.querySelector('.plate-mark'))
                 .gridTemplateColumns.split(' ').length,
               ground: getComputedStyle(document.body).backgroundColor,
      board: getComputedStyle(document.documentElement).getPropertyValue('--board').trim(),
               board: getComputedStyle(document.documentElement)
                 .getPropertyValue('--board').trim(),
               w: document.documentElement.scrollWidth,
               h: document.documentElement.scrollHeight };
    })()`,
  });

  // The squares are the argument. 100 of them, one per 250 views, the same
  // spec the room draws from — a card that disagreed with its page would be
  // worse than no card.
  assert.equal(value.squares, 100, `the card draws ${value.squares} squares, not 100`);
  assert.equal(value.cols, 20, `the squares are in ${value.cols} columns, not 20`);

  const said = value.text.toLowerCase();
  assert.ok(said.includes(fig.value.toLowerCase()), `the card does not show “${fig.value}”`);
  assert.ok(said.includes('1 square = 250 views'), 'the card draws squares but never says what one is');
  assert.ok(said.includes(content.meta.name.toLowerCase()), 'the card does not say whose work this is');
  for (const w of content.work) {
    assert.ok(said.includes(w.title.toLowerCase()), `the card is missing “${w.title}”`);
  }

  assertOnTheBoard(value, "the card's ground");
  assert.equal(value.w, 1200, `the card is ${value.w}px wide`);
  assert.equal(value.h, 630, `the card is ${value.h}px tall`);
});

test('the card itself says who he is and what he is asking for', async () => {
  const { value } = await render(`${server.origin}/share-card.html`, {
    width: 1200, height: 630,
    script: `(async () => {
      await document.fonts.ready;
      return { text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
               ground: getComputedStyle(document.body).backgroundColor,
      board: getComputedStyle(document.documentElement).getPropertyValue('--board').trim(),
               board: getComputedStyle(document.documentElement)
                 .getPropertyValue('--board').trim(),
               w: document.documentElement.scrollWidth,
               h: document.documentElement.scrollHeight };
    })()`,
  });

  // innerText is what a reader actually sees, which on this card is set in
  // capitals — so the words are matched without regard to case.
  const said = value.text.toLowerCase();
  assert.ok(said.includes(content.meta.name.toLowerCase()), 'the card does not say his name');
  for (const line of content.home.statements) {
    assert.ok(said.includes(line.toLowerCase()), `the card is missing “${line}”`);
  }
  // Black, like everywhere else — a white card from a black site reads as
  // somebody else's link.
  assertOnTheBoard(value, "the card's ground");
  // Exactly the frame, with nothing hanging off it to be cropped away.
  assert.equal(value.w, 1200, `the card is ${value.w}px wide`);
  assert.equal(value.h, 630, `the card is ${value.h}px tall`);
});

test('a wrong URL still lands in his world, with a way out of it', async () => {
  const res = await fetch(`${server.origin}/does-not-exist.html`);
  assert.equal(res.status, 404, 'a missing page does not answer 404');
  assert.match(res.headers.get('content-type') ?? '', /text\/html/,
    'a missing page answers in plain text, not the site');

  const { value } = await render(`${server.origin}/does-not-exist.html`, {
    width: 1440, height: 900,
    script: `(() => ({
      ground: getComputedStyle(document.body).backgroundColor,
      board: getComputedStyle(document.documentElement).getPropertyValue('--board').trim(),
      text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
      links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      styled: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily,
    }))()`,
  });

  assertOnTheBoard(value, 'the 404 (the stylesheet did not reach it)');
  assert.ok(value.text.toLowerCase().includes(content.meta.name.toLowerCase()),
    'the 404 does not say whose site it is');

  // Every door, and the one action, from a dead end.
  for (const door of content.home.doors) {
    assert.ok(value.links.some((h) => h && h.endsWith(door.href)),
      `no way through to ${door.href} from the 404`);
  }
  assert.ok(value.links.some((h) => h && h.startsWith('mailto:')),
    'the 404 drops the one action the site is for');
});

test('the 404 survives being served at a path that never existed', async () => {
  // This is the whole difficulty of a 404 on GitHub Pages: the body comes back
  // for /a/b/c, so the browser resolves every relative URL against /a/b/ and
  // the stylesheet, the fonts and the links all miss.
  const html = await readFile(join(ROOT, '404.html'), 'utf8');
  const urls = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length > 0, 'the 404 references nothing at all');
  for (const u of urls) {
    assert.ok(/^(https?:|mailto:|\/|#)/.test(u),
      `the 404 points at “${u}” — served at /a/b/c that resolves to /a/b/${u}`);
  }

  const deep = `${server.origin}/some/path/that/never/was`;
  const res = await fetch(deep);
  assert.equal(res.status, 404, 'a deep missing path does not answer 404');

  const { value } = await render(deep, {
    width: 1440, height: 900,
    script: `(() => ({
      ground: getComputedStyle(document.body).backgroundColor,
      board: getComputedStyle(document.documentElement).getPropertyValue('--board').trim(),
      sheets: document.styleSheets.length,
      broken: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
    }))()`,
  });
  assertOnTheBoard(value, 'served four deep the 404 (stylesheet resolved to the wrong folder)');
  assert.ok(value.sheets > 0, 'served four deep the 404 loaded no stylesheet at all');
  assert.equal(value.broken, 0, 'served four deep the 404 has a broken image');
});

test('the 404 and the card stay out of search results', async () => {
  for (const file of ['404.html', ...SHARE_CARDS.map((c) => c.source)]) {
    const html = await readFile(join(ROOT, file), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex">/,
      `${file} is indexable — it will turn up in a search for his name`);
  }
});

test('the pages that are not rooms never drift from sync.mjs either', async () => {
  for (const [file, renderer] of Object.entries({ ...REDIRECTS, ...EXTRAS })) {
    const onDisk = await readFile(join(ROOT, file), 'utf8');
    assert.equal(onDisk, renderer(content),
      `${file} has been hand-edited, or content.js changed without \`npm run sync\``);
  }
});

test('the live origin is written down once, not guessed at in five places', async () => {
  assert.equal(SITE, ORIGIN, 'sync.mjs disagrees with the live origin');
});
