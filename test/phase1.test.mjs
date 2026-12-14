// Phase 1 proof: one source of truth, no drift, and every approved fact
// readable in a real browser with scripting unavailable.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { content, textOf, draftNodes } from '../content.js';
import { renderPage } from '../tools/sync.mjs';
import { serve } from '../tools/serve.mjs';
import { render } from './browser.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

let server;
let domJsOff;
let domJsOn;

before(async () => {
  server = await serve(0, ROOT);
  domJsOff = (await render(`${server.origin}/index.html`, { js: false })).html;
  domJsOn = (await render(`${server.origin}/index.html`, { js: true })).html;
});
after(() => server?.close());

test('index.html on disk matches what sync.mjs generates (no drift)', async () => {
  const onDisk = await readFile(join(ROOT, 'index.html'), 'utf8');
  assert.equal(onDisk, renderPage(content),
    'index.html is stale — run `npm run sync` and commit the result');
});

test('identity and education are present with scripting unavailable', () => {
  const { name, email, education } = content.meta;
  for (const fact of [name, email, education.school, education.degree, String(education.classOf)]) {
    assert.ok(domJsOff.includes(fact), `missing without JS: ${fact}`);
  }
});

test('every approved proof number is present with scripting unavailable', () => {
  for (const item of content.proof) {
    assert.ok(domJsOff.includes(item.value), `missing proof value: ${item.value}`);
    assert.ok(domJsOff.includes(textOf(item.label)), `missing proof label: ${textOf(item.label)}`);
  }
});

test('all three case studies and their consultant-style fields are present', () => {
  assert.equal(content.work.length, 3);
  for (const w of content.work) {
    assert.ok(domJsOff.includes(w.title), `missing work title: ${w.title}`);
    for (const field of ['answer', 'problem', 'approach', 'thinking', 'impact']) {
      assert.ok(w[field], `${w.id} is missing its ${field}`);
      assert.ok(domJsOff.includes(textOf(w[field])), `${w.id}.${field} not rendered`);
    }
  }
});

test('experience and also-building entries are present', () => {
  for (const e of content.experience) {
    assert.ok(domJsOff.includes(e.org), `missing experience org: ${e.org}`);
  }
  for (const b of content.alsoBuilding) {
    assert.ok(domJsOff.includes(b.name), `missing also-building: ${b.name}`);
  }
});

test('email is the only primary action, and no phone number ships', () => {
  const mailtos = [...domJsOff.matchAll(/href="mailto:([^"]+)"/g)].map((m) => m[1]);
  assert.ok(mailtos.length >= 1, 'no mailto link found');
  assert.deepEqual([...new Set(mailtos)], [content.meta.email],
    'page links to an email address other than the approved one');
  assert.ok(!/href="tel:/.test(domJsOff), 'page must not contain a phone number');
  assert.ok(!/\+?\d[\d ()-]{8,}\d/.test(domJsOff.replace(/<script[\s\S]*?<\/script>/g, '')),
    'page contains something shaped like a phone number');
});

// Literal allowlist. Deriving this from content.js would make the test
// tautological: an unapproved link added to content.js would approve itself.
const APPROVED_HOSTS = ['www.youtube.com', 'www.linkedin.com'];

test('secondary links resolve to approved destinations only', () => {
  const external = [...domJsOff.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  for (const href of external) {
    assert.ok(APPROVED_HOSTS.includes(new URL(href).host),
      `unapproved external host: ${href}`);
  }
  // And nothing in the HTML may link somewhere content.js does not declare.
  const declared = content.contact.links.map((l) => l.href)
    .concat(content.work.map((w) => w.link?.href).filter(Boolean));
  for (const href of external) {
    assert.ok(declared.includes(href), `link in index.html not declared in content.js: ${href}`);
  }
});

test('every draft fact renders a visible DRAFT mark, and no others appear', () => {
  const drafts = draftNodes(content);
  const marks = [...domJsOff.matchAll(/data-draft="true"/g)];
  assert.equal(marks.length, drafts.length,
    `expected ${drafts.length} DRAFT marks, found ${marks.length}`);
  // Visible, not merely a data attribute — but only when there is one to show.
  assert.equal(domJsOff.includes('>DRAFT<'), drafts.length > 0);
});

test('the deploy gate blocks on drafts and reflects real content state', async () => {
  const { gate } = await import('../tools/gate.mjs');
  const { draft } = await import('../content.js');

  // Always true: a draft anywhere blocks the gate.
  const planted = gate({ some: { nested: draft('not approved yet') } });
  assert.equal(planted.ok, false, 'gate must block when a draft exists');
  assert.equal(planted.blocking.length, 1);

  // And the gate's verdict on real content matches that content's draft count.
  const real = gate(content);
  assert.equal(real.ok, draftNodes(content).length === 0);
});

test('the photo exists, is compressed, and carries real alt text', async () => {
  const { stat } = await import('node:fs/promises');
  const { photo } = content.meta;
  const info = await stat(join(ROOT, photo.src));
  assert.ok(info.isFile(), `missing image: ${photo.src}`);
  assert.ok(info.size < 500_000, `image too heavy: ${Math.round(info.size / 1024)}KB`);
  assert.ok(photo.alt.length > 20, 'alt text must describe the image, not label it');
  assert.ok(domJsOff.includes(`src="${photo.src}"`), 'photo not rendered');
  assert.match(domJsOff, /<img[^>]+width="\d+"[^>]+height="\d+"/,
    'image needs width/height to avoid layout shift');
});

test('the page is a plain readable column without JS, and JS adds no words', () => {
  const words = (html) => html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  assert.equal(words(domJsOn), words(domJsOff),
    'JS changed the visible text — all words must come from the static HTML');
});
