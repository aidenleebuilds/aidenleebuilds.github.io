// Generates index.html from content.js. Run `npm run sync` after any content edit.
// Phase 2 styled the hero and proof strip; Phase 3 the selected work.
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

/** One sentence per line, with the final sentence carrying the accent.
 *  Spans keep the original spacing, so the h1's text still reads as one string. */
function headline(hero) {
  const sentences = hero.headline.match(/[^.!?]+[.!?]+\s*/g) ?? [hero.headline];
  return sentences.map((piece) => {
    const isAccent = hero.accent && piece.trim() === hero.accent.trim();
    return `<span class="h1-line${isAccent ? ' accent' : ''}">${esc(piece)}</span>`;
  }).join('');
}

export function renderPage(c = content) {
  const { meta, nav, hero, proof, work, experience, alsoBuilding, about, contact } = c;

  const proofHtml = proof.map((p) => `
          <li>
            <span class="proof-figure">${esc(p.value)}</span>
            <span class="proof-caption">${field(p.label)}${p.note ? ` <span class="proof-note">(${esc(p.note)})</span>` : ''}</span>
          </li>`).join('');

  /** One ledger entry: identity in the rail, the argument in the body.
   *  Answer first, then the consultant structure under labels. */
  const caseRow = (label, value) => `
            <div class="case-row"><dt>${esc(label)}</dt><dd>${field(value)}</dd></div>`;

  /** A case's picture of the work, or a visible placeholder until it arrives. */
  const caseMedia = (m) => isDraft(m)
    ? `
          <p class="case-media case-media-draft">${field(m)}</p>`
    : `
          <img class="case-media${m.cutout ? ' case-media-cutout' : ''}" src="${esc(m.src)}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async">`;

  const workHtml = work.map((w, i) => `
        <li class="case" id="${esc(w.id)}">
          <div class="case-head">
            <p class="case-index" aria-hidden="true">${String(i + 1).padStart(2, '0')}</p>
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
  <link rel="preload" href="assets/fonts/bricolage-800.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <div class="wrap site-bar">
      <span class="site-name">${esc(meta.name)}</span>
      <span class="site-where">${esc(meta.education.school.replace('University of California, ', 'UC '))} · Class of ${esc(meta.education.classOf)}</span>
      <nav class="site-nav" aria-label="Sections">${nav.map((n) => `
        <a href="${esc(n.href)}">${esc(n.label)}</a>`).join('')}
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="hero">
      <div class="wrap">
        <h1>${headline(hero)}</h1>
        <p class="hero-sub">${field(hero.subline)}</p>
        <div class="hero-acts">
          <a class="btn" href="${esc(hero.cta.href)}">${esc(hero.cta.label)}</a>
          ${contact.links.map((l) => `<a class="link-alt" href="${esc(l.href)}">${esc(l.label)}</a>`).join('\n          ')}
        </div>
      </div>
    </section>

    <section class="proof" aria-labelledby="proof-h">
      <div class="wrap">
        <h2 class="sr-only" id="proof-h">Proof</h2>
        <ul class="proof-grid">${proofHtml}
        </ul>
      </div>
    </section>

    <section class="work" aria-labelledby="work">
      <div class="wrap">
        <h2 id="work">Selected work</h2>
        <ol class="cases">${workHtml}
        </ol>
      </div>
    </section>

    <section class="experience" aria-labelledby="experience">
      <div class="wrap">
        <h2 id="experience">Experience</h2>
        <ul class="roles">${experienceHtml}
        </ul>

        <div class="also">
          <h3 class="also-head">Also building</h3>
          <ul class="also-list">${alsoHtml}
          </ul>
        </div>
      </div>
    </section>

    <section class="about" aria-labelledby="about">
      <div class="wrap about-grid">
        <h2 id="about">About</h2>
        <div class="about-rail">
          <img class="portrait" src="${esc(meta.photo.src)}" alt="${esc(meta.photo.alt)}" width="${meta.photo.width}" height="${meta.photo.height}" loading="lazy" decoding="async">
        </div>
        <div class="about-body">
          <p class="about-text">${field(about.paragraph)}</p>
          <p class="about-edu">${esc(meta.education.school)} · ${esc(meta.education.degree)} · Class of ${esc(meta.education.classOf)}</p>
        </div>
      </div>
    </section>

    <footer class="contact" aria-labelledby="contact">
      <div class="wrap">
        <h2 id="contact">Contact</h2>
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
