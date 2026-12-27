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
import { PAGES, REDIRECTS, EXTRAS, SITE } from '../tools/sync.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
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

test('the share image exists, is the shape every scraper crops to, and is light', async () => {
  const { tags } = metaOf(await readFile(join(ROOT, 'index.html'), 'utf8'));
  const rel = tags['og:image'].slice(`${ORIGIN}/`.length);
  const file = join(ROOT, rel);

  const info = await stat(file).catch(() => null);
  assert.ok(info, `og:image points at ${rel}, which is not in the repo`);

  // PNG: width and height are the two big-endian 32-bit words of the IHDR.
  const buf = await readFile(file);
  assert.equal(buf.subarray(1, 4).toString('ascii'), 'PNG', `${rel} is not a PNG`);
  const [w, h] = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  assert.equal(w, 1200, `${rel} is ${w}px wide, not 1200`);
  assert.equal(h, 630, `${rel} is ${h}px tall, not 630`);

  assert.ok(info.size <= 300 * 1024,
    `${rel} is ${Math.round(info.size / 1024)}K — too heavy for a preview nobody asked for`);
});

test('the card itself says who he is and what he is asking for', async () => {
  const { value } = await render(`${server.origin}/share-card.html`, {
    width: 1200, height: 630,
    script: `(async () => {
      await document.fonts.ready;
      return { text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
               ground: getComputedStyle(document.body).backgroundColor,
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
  const [r, g, b] = value.ground.match(/\d+/g).slice(0, 3).map(Number);
  assert.ok((r + g + b) / 3 < 40, `the card's ground is ${value.ground}`);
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
      text: document.body.innerText.replace(/\\s+/g, ' ').trim(),
      links: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      styled: getComputedStyle(document.querySelector('h1') ?? document.body).fontFamily,
    }))()`,
  });

  const [r, g, b] = value.ground.match(/\d+/g).slice(0, 3).map(Number);
  assert.ok((r + g + b) / 3 < 40,
    `the 404 is ${value.ground} — the stylesheet did not reach it`);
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
      sheets: document.styleSheets.length,
      broken: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
    }))()`,
  });
  const [r, g, b] = value.ground.match(/\d+/g).slice(0, 3).map(Number);
  assert.ok((r + g + b) / 3 < 40,
    `served four deep the 404 is ${value.ground} — its stylesheet resolved against the wrong folder`);
  assert.ok(value.sheets > 0, 'served four deep the 404 loaded no stylesheet at all');
  assert.equal(value.broken, 0, 'served four deep the 404 has a broken image');
});

test('the 404 and the card stay out of search results', async () => {
  for (const file of ['404.html', 'share-card.html']) {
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
