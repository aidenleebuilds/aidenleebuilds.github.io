// Generates index.html from content.js. Run `npm run sync` after any content edit.
// Round 2 world: Data Portraits — every counted figure is drawn as a flat
// stepped-square plate that states its own key, so no two plates imply a shared
// axis. See .impeccable/surfaces/index-html.md for the direction contract.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { content, textOf, isDraft } from '../content.js';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

/** Render a content value, appending a visible DRAFT mark when unapproved. */
const field = (value) => isDraft(value)
  ? `${esc(textOf(value))} <span class="draft" data-draft="true">DRAFT</span>`
  : esc(textOf(value));

/** One sentence per line; the final sentence carries the accent. */
function headline(hero) {
  const sentences = hero.headline.match(/[^.!?]+[.!?]+\s*/g) ?? [hero.headline];
  return sentences.map((piece) => {
    const isAccent = hero.accent && piece.trim() === hero.accent.trim();
    return `<span class="h1-line${isAccent ? ' accent' : ''}">${esc(piece)}</span>`;
  }).join('');
}

// ---------------------------------------------------------------------------
// The plates.
//
// Each counted fact is drawn as squares. The squares are only comparable WITHIN
// a plate, so every plate prints its own key ("1 square = 250 views"). Four
// different units on one axis would be a lie, and this page is partly about a
// talk on telling them.
// ---------------------------------------------------------------------------

/** How each approved figure is drawn. Keyed by the label it carries in content.js. */
const PLATES = {
  'total views on Mr. Money’s Business Academy': {
    unit: 'views', per: 250, squares: 100, cols: 10,
    key: '1 square = 250 views',
  },
  'people in the audience at my TEDx talk': {
    unit: 'people in the room', per: 10, squares: 35, cols: 7,
    key: '1 square = 10 people',
  },
  'units of blood collected at a drive I organized': {
    unit: 'units of blood', per: 1, squares: 21, cols: 7,
    key: '1 square = 1 unit',
    // The only plate with real parts: 4 of the 21 units came from LatinX donors,
    // 3 from African American donors. Both approved by Aiden on 2026-12-16.
    parts: [{ n: 4, cls: 'is-a', what: 'from LatinX donors' },
            { n: 3, cls: 'is-b', what: 'from African American donors' }],
  },
  'students trained as Student Ambassador': {
    unit: 'students trained', per: 1, squares: 100, cols: 10,
    key: '1 square = 1 student',
  },
};

function plateMark(spec) {
  const parts = spec.parts ?? [];
  let cursor = 0;
  const assigned = [];
  for (const p of parts) {
    for (let i = 0; i < p.n; i++) assigned[cursor++] = p.cls;
  }
  const cells = [];
  for (let i = 0; i < spec.squares; i++) {
    const cls = assigned[i] ? ` ${assigned[i]}` : '';
    cells.push(`<i class="sq${cls}"></i>`);
  }
  return `<span class="plate-mark" aria-hidden="true" style="--cols:${spec.cols}">${cells.join('')}</span>`;
}

function plate(p) {
  const spec = PLATES[textOf(p.label)];
  if (!spec) return '';
  const partsNote = (spec.parts ?? [])
    .map((x) => `${x.n} ${x.what}`).join(', ');
  return `
          <li class="fig" data-figure="${esc(p.value)}" data-unit="${esc(spec.unit)}">
            ${plateMark(spec)}
            <p class="fig-value">${esc(p.value)}</p>
            <p class="fig-label">${field(p.label)}</p>
            <p class="fig-key">${esc(spec.key)}${partsNote ? ` · ${esc(partsNote)}` : ''}</p>
          </li>`;
}

export function renderPage(c = content) {
  const { meta, nav, headings, hero, proof, work, experience, alsoBuilding, about, contact } = c;

  const proofHtml = proof.map(plate).join('');

  const caseRow = (label, value) => `
            <div class="case-row"><dt>${esc(label)}</dt><dd>${field(value)}</dd></div>`;

  const caseMedia = (m) => isDraft(m)
    ? `
          <p class="case-media case-media-draft">${field(m)}</p>`
    : `
          <img class="case-media${m.cutout ? ' case-media-cutout' : ''}" src="${esc(m.src)}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async">`;

  const workHtml = work.map((w) => `
        <li class="case" id="${esc(w.id)}">
          <div class="case-head">
            <h3 class="case-title">${esc(w.title)}</h3>
            <p class="case-meta"><span>${esc(w.context)}</span><span>${esc(w.dates)}</span></p>
          </div>
          <div class="case-body">
            <p class="case-answer">${field(w.answer)}</p>
            <dl class="case-detail">${caseRow('Problem', w.problem)}${caseRow('Approach', w.approach)}${caseRow('How I thought about it', w.thinking)}${caseRow('Impact', w.impact)}
            </dl>${w.link ? `
            <a class="case-link" href="${esc(w.link.href)}" target="_blank" rel="noopener noreferrer"><span class="case-link-label">${esc(w.link.label)}</span><span class="sr-only"> (opens in a new tab)</span></a>` : ''}
          </div>${caseMedia(w.media)}
        </li>`).join('');

  const experienceHtml = experience.map((e) => `
          <li class="role">
            <p class="role-dates">${esc(e.dates)}</p>
            <div class="role-body">
              <h3 class="role-title">${esc(e.role === e.org ? e.org : `${e.role}, ${e.org}`)}</h3>
              <p class="role-detail">${field(e.detail)}</p>
            </div>
          </li>`).join('');

  const alsoHtml = alsoBuilding.map((b) => `
            <li>
              <span class="also-name">${esc(b.name)}</span>
              <span class="also-detail">${field(b.detail)}</span>
            </li>`).join('');

  const linksHtml = contact.links.map((l) => `
          <a class="link-alt" href="${esc(l.href)}">${esc(l.label)}</a>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.name)} — ${esc(meta.tagline)}</title>
  <meta name="description" content="${esc(meta.description)}">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/big-shoulders-display-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="styles.css">
  <script src="reveal.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <div class="wrap legend">
      <span class="legend-name">${esc(meta.name)}</span>
      <span class="legend-where">${esc(meta.education.school.replace('University of California, ', 'UC '))}, Business, class of ${esc(meta.education.classOf)}</span>
      <nav class="legend-nav" aria-label="Sections">${nav.map((n) => `
        <a href="${esc(n.href)}">${esc(n.label)}</a>`).join('')}
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-say">
          <h1>${headline(hero)}</h1>
          <p class="hero-sub">${field(hero.subline)}</p>
          <div class="hero-acts">
            <a class="btn" href="${esc(hero.cta.href)}">${esc(hero.cta.label)}</a>
            ${contact.links.map((l) => `<a class="link-alt" href="${esc(l.href)}">${esc(l.label)}</a>`).join('\n            ')}
          </div>
        </div>

        <section class="plates" aria-labelledby="proof-h">
          <h2 class="plates-head" id="proof-h">${esc(headings.plates)}</h2>
          <ul class="plate-list" data-stagger>${proofHtml}
          </ul>
        </section>
      </div>
    </section>

    <section class="work" aria-labelledby="work" data-reveal>
      <div class="wrap">
        <h2 id="work">${esc(headings.work)}</h2>
        <ol class="cases" data-stagger>${workHtml}
        </ol>
      </div>
    </section>

    <section class="experience" aria-labelledby="experience" data-reveal>
      <div class="wrap">
        <h2 id="experience">${esc(headings.experience)}</h2>
        <ul class="roles" data-stagger>${experienceHtml}
        </ul>

        <div class="also">
          <h3 class="also-head">${esc(headings.also)}</h3>
          <ul class="also-list" data-stagger>${alsoHtml}
          </ul>
        </div>
      </div>
    </section>

    <section class="about" aria-labelledby="about" data-reveal>
      <div class="wrap about-grid">
        <h2 id="about">${esc(headings.about)}</h2>
        <div class="about-rail">
          <img class="portrait" src="${esc(meta.photo.src)}" alt="${esc(meta.photo.alt)}" width="${meta.photo.width}" height="${meta.photo.height}" loading="lazy" decoding="async">
        </div>
        <div class="about-body">
          <p class="about-text">${field(about.paragraph)}</p>
          <p class="about-edu">${esc(meta.education.school)}, ${esc(meta.education.degree)}, class of ${esc(meta.education.classOf)}</p>
        </div>
      </div>
    </section>

    <footer class="contact" aria-labelledby="contact" data-reveal>
      <div class="wrap">
        <h2 id="contact">${esc(headings.contact)}</h2>
        <div class="contact-acts">
          <a class="btn" href="mailto:${esc(contact.email)}">${esc(hero.cta.label)}</a>${linksHtml}
        </div>
        <p class="contact-email"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p>
      </div>
    </footer>
  </main>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  await writeFile(join(root, 'index.html'), renderPage(content), 'utf8');
  console.log('Wrote index.html from content.js');
}
