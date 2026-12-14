// Generates index.html from content.js. Run `npm run sync` after any content edit.
// The Phase 1 page is deliberately plain: semantic HTML in a readable column.
// Visual design lands in Phase 2 and replaces the baseline style block below.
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

const BASELINE_STYLE = `
    :root { color-scheme: light dark; }
    body { margin: 0 auto; padding: 2rem 1.25rem 6rem; max-width: 42rem;
      font: 1rem/1.6 system-ui, sans-serif; }
    h1 { font-size: 1.75rem; line-height: 1.2; }
    h2 { margin-top: 3rem; font-size: 1.25rem; }
    h3 { margin-bottom: .25rem; font-size: 1.05rem; }
    dt { font-weight: 600; }
    dd { margin: 0 0 1rem; }
    .meta { opacity: .7; font-size: .9rem; }
    .draft { padding: .1em .4em; border-radius: .2em; background: #b00020; color: #fff;
      font-size: .7em; font-weight: 700; letter-spacing: .05em; vertical-align: middle; }
    article { margin-bottom: 2.5rem; }
    footer { margin-top: 4rem; }
`.trim();

export function renderPage(c = content) {
  const { meta, hero, proof, work, experience, alsoBuilding, about, contact } = c;

  const proofHtml = proof.map((p) => `
        <div>
          <dt>${esc(p.value)}</dt>
          <dd>${field(p.label)}${p.note ? ` <span class="meta">(${esc(p.note)})</span>` : ''}</dd>
        </div>`).join('');

  const workHtml = work.map((w) => `
      <article id="${esc(w.id)}">
        <h3>${esc(w.title)}</h3>
        <p class="meta">${esc(w.context)} · ${esc(w.dates)}</p>
        <p><strong>${field(w.answer)}</strong></p>
        <dl>
          <dt>Problem</dt><dd>${field(w.problem)}</dd>
          <dt>Approach</dt><dd>${field(w.approach)}</dd>
          <dt>How I thought about it</dt><dd>${field(w.thinking)}</dd>
          <dt>Impact</dt><dd>${field(w.impact)}</dd>
        </dl>
        ${w.link ? `<p><a href="${esc(w.link.href)}">${esc(w.link.label)}</a></p>` : ''}
      </article>`).join('');

  const experienceHtml = experience.map((e) => `
        <div>
          <dt>${esc(e.role === e.org ? e.org : `${e.role}, ${e.org}`)}</dt>
          <dd><span class="meta">${esc(e.dates)}</span><br>${field(e.detail)}</dd>
        </div>`).join('');

  const alsoHtml = alsoBuilding.map((b) => `
        <li><strong>${esc(b.name)}</strong> — ${field(b.detail)}</li>`).join('');

  const linksHtml = contact.links.map((l) => `
        <li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(meta.name)} — business, built with AI</title>
  <meta name="description" content="${esc(hero.headline)}">
  <style>
${BASELINE_STYLE}
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${esc(hero.headline)}</h1>
      <p>${field(hero.subline)}</p>
      <p><a href="${esc(hero.cta.href)}">${esc(hero.cta.label)}</a></p>
      <img src="${esc(meta.photo.src)}" alt="${esc(meta.photo.alt)}"
           width="${meta.photo.width}" height="${meta.photo.height}">
    </header>

    <section aria-labelledby="proof">
      <h2 id="proof">Proof</h2>
      <dl>${proofHtml}
      </dl>
    </section>

    <section aria-labelledby="work">
      <h2 id="work">Selected work</h2>${workHtml}
    </section>

    <section aria-labelledby="experience">
      <h2 id="experience">Experience</h2>
      <dl>${experienceHtml}
      </dl>
      <h3>Also building</h3>
      <ul>${alsoHtml}
      </ul>
    </section>

    <section aria-labelledby="about">
      <h2 id="about">About</h2>
      <p>${field(about.paragraph)}</p>
      <p class="meta">${esc(meta.education.school)} · ${esc(meta.education.degree)} · Class of ${esc(meta.education.classOf)}</p>
    </section>

    <footer aria-labelledby="contact">
      <h2 id="contact">Contact</h2>
      <p><a href="mailto:${esc(contact.email)}">Email me</a></p>
      <ul>${linksHtml}
      </ul>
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
