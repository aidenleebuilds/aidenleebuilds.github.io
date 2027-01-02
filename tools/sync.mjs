// Generates every page from content.js. Run `npm run sync` after any content edit.
//
// Round 3 world: Night Board — the chalk board of round 2 turned off. Black
// ground, chalk type, one structural blue, and the same flat counted squares.
// The site is real files, not one scroll: a front page of three doors, and a
// page behind each door. Hobbies was the fourth door until 2026-12-27, when
// Aiden folded it into About me. See .impeccable/surfaces/index-html.md.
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

// ---------------------------------------------------------------------------
// The icon set.
//
// Hand-authored, one geometry: a 48-unit square, 2.5-unit chalk strokes, square
// ends, no rounded corners except where a real object has them. They are design,
// not content, so they live here — content.js only names which one to draw.
// ---------------------------------------------------------------------------
const ICONS = {
  // Front page
  // The three doors carry their parts in document order so each door can move
  // its own way under a pointer: two sheets that fan, three bars that step up,
  // a head that lifts. See "A door answers in its own voice" in styles.css.
  stack: '<rect x="6" y="6" width="27" height="27"/><rect x="15" y="15" width="27" height="27"/>',
  steps: '<path d="M4 43H44"/><rect x="7" y="31" width="9" height="10"/><rect x="20" y="22" width="9" height="19"/><rect x="33" y="11" width="9" height="30"/>',
  portrait: '<circle cx="24" cy="16" r="9"/><path d="M8 43l6-13h20l6 13"/>',
  shapes: '<circle cx="14" cy="15" r="8"/><rect x="27" y="7" width="16" height="16"/><path d="M24 29l9 15H15z"/>',
  clock: '<circle cx="24" cy="24" r="17"/><path d="M24 12v12h9"/>',
  magnify: '<circle cx="21" cy="21" r="13"/><path d="M30.5 30.5L42 42"/><path d="M16 24v-4M21 24v-9M26 24v-6"/>',
  // Reach
  envelope: '<rect x="4" y="10" width="40" height="28"/><path d="M4 12l20 16 20-16"/>',
  linkedin: '<rect x="5" y="5" width="38" height="38"/><path d="M15 21v13M15 13.5v2.5M24 34V21"/><path d="M24 27a6 6 0 0 1 12 0v7"/>',
  // Projects
  speech: '<path d="M6 8h36v23H24l-9 9v-9H6z"/><path d="M16 16v7M22 13v13M28 17v5M34 15v9"/>',
  play: '<rect x="4" y="10" width="40" height="28" rx="5"/><path d="M20 18l10 6-10 6z"/>',
  mic: '<rect x="18" y="5" width="12" height="21" rx="6"/><path d="M11 22a13 13 0 0 0 26 0"/><path d="M24 35v8M16 43h16"/>',
  // Experience
  house: '<path d="M6 23L24 7l18 16"/><path d="M11 21v21h26V21"/><path d="M19 42V30h10v12"/>',
  up: '<path d="M24 42V11"/><path d="M9 26L24 11l15 15"/>',
  globe: '<circle cx="24" cy="24" r="17"/><path d="M7 24h34"/><path d="M24 7c5 5 7 11 7 17s-2 12-7 17c-5-5-7-11-7-17s2-12 7-17z"/>',
  deck: '<rect x="5" y="7" width="38" height="26"/><path d="M14 27v-6M22 27V14M30 27v-9"/><path d="M24 33v9"/>',
  drop: '<path d="M24 5l11 16a13 13 0 1 1-22 0z"/>',
  book: '<path d="M5 9h13a6 6 0 0 1 6 6v26a6 6 0 0 0-6-6H5z"/><path d="M43 9H30a6 6 0 0 0-6 6v26a6 6 0 0 1 6-6h13z"/>',
  people: '<circle cx="18" cy="16" r="8"/><path d="M4 42v-3a14 14 0 0 1 28 0v3"/><circle cx="36" cy="20" r="5"/><path d="M36 30a9 9 0 0 1 8 9"/>',
  // The three kinds of dishonesty the TEDx talk took apart. A half-truth is
  // the site's own counted square with half of it inked — the one piece of
  // vocabulary this page already has for "some of a whole". The other two are
  // what happens to a true thing: it gets pulled out of shape, or it is simply
  // struck out.
  half: '<rect x="7" y="10" width="34" height="28"/><path d="M24 10v28"/><rect x="7" y="10" width="17" height="28" fill="currentColor" stroke="none"/>',
  stretch: '<rect x="5" y="17" width="12" height="14"/><path d="M21 24h20"/><path d="M34 17l7 7-7 7"/>',
  cross: '<circle cx="24" cy="24" r="17"/><path d="M16 16l16 16M32 16L16 32"/>',
  // What Mr. Money's episodes are about.
  tag: '<path d="M5 5h20l18 18-20 20L5 25z"/><circle cx="15" cy="15" r="3.5"/>',
  megaphone: '<path d="M5 18h9l17-9v30l-17-9H5z"/><path d="M13 27v11h8v-7"/><path d="M37 19a9 9 0 0 1 0 10"/>',
  coin: '<circle cx="24" cy="24" r="17"/><path d="M24 12v24"/><path d="M30 18.5c0-2.6-2.7-4.2-6-4.2s-6 1.6-6 4.2 2.7 3.7 6 4.6 6 2 6 4.6-2.7 4.2-6 4.2-6-1.6-6-4.2"/>',
  // Hobbies
  trend: '<path d="M6 6v36h36"/><path d="M12 33l9-9 7 6 13-15"/><path d="M32 15h9v9"/>',
  dumbbell: '<path d="M7 18v12M13 13v22M35 13v22M41 18v12"/><path d="M13 24h22"/>',
  note: '<path d="M19 35V11l20-5v24"/><ellipse cx="13" cy="35" rx="6.5" ry="5.5"/><ellipse cx="33" cy="30" rx="6.5" ry="5.5"/>',
  pen: '<path d="M33 5l10 10L17 41 5 43l2-12z"/><path d="M27 11l10 10"/><path d="M7 31l10 10"/>',
};

// The size a door's peek is cut and shipped at. Twice the 270px it is drawn at,
// so it stays sharp on a retina screen; tools/crop.mjs cuts to this.
export const PEEK = { width: 540, height: 280, quality: 72 };

/** A name split so each letter can answer the light on its own.

    Split here rather than in site.js on purpose: this site is held to a test
    that says script adds no words to a page, and letters spliced in by script
    read as new ones against the no-script copy. Emitted with no whitespace
    between the spans, so the element's text is still exactly the name. */
function letters(text) {
  return [...text].map((ch) => (ch === ' '
    ? '<span class="ch-gap"> </span>'
    : `<span class="ch">${esc(ch)}</span>`)).join('');
}

function icon(name, cls = 'icon') {
  const body = ICONS[name];
  if (!body) throw new Error(`sync: no icon named “${name}”`);
  return `<svg class="${cls}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">${body}</svg>`;
}

// ---------------------------------------------------------------------------
// The plates. A counted fact drawn as squares: every square is a real unit,
// and squares are comparable only within one plate, which is why a plate
// prints its own key — four different units on one axis would be a lie, and
// this site carries a talk about telling them.
//
// The rooms stopped drawing these on 2026-12-27 (see plate() below). Only the
// Projects share card still does: a card has one job, in a feed, with no
// scroll — the squares are the argument there, and there is nothing under them
// competing to be read.
// ---------------------------------------------------------------------------
const PLATES = {
  views: { per: 250, squares: 100, cols: 20, key: '1 square = 250 views' },
};

function plateMark(spec) {
  const assigned = [];
  for (const p of spec.parts ?? []) for (let i = 0; i < p.n; i++) assigned.push(p.cls);
  const cells = [];
  for (let i = 0; i < spec.squares; i++) {
    cells.push(`<i class="sq${assigned[i] ? ` ${assigned[i]}` : ''}"></i>`);
  }
  return `<span class="plate-mark" aria-hidden="true" style="--cols:${spec.cols}">${cells.join('')}</span>`;
}

/** The words of a chip that are not the number: '25k+ views' -> 'views'. */
export function unitOf(fact) {
  const rest = fact.chip.startsWith(fact.value)
    ? fact.chip.slice(fact.value.length).trim() : '';
  if (!rest) throw new Error(`sync: chip “${fact.chip}” does not start with “${fact.value}”`);
  return rest;
}

/** One counted figure. `id` is a key in content.proof.

    It was a grid of counted squares until 2026-12-27. The squares were honest
    — each one a real unit, each plate printing its own key — but they asked
    the reader to count before they could know, and the number was the smaller
    thing on the row. Aiden's steer: assume the reader is impatient. So the
    number is the figure now, at a size you can read across the room, and the
    squares are gone. The note under it keeps the breakdown the key used to
    carry. */
function plate(id) {
  const fig = content.proof.find((p) => p.id === id);
  if (!fig) throw new Error(`sync: no figure named “${id}”`);
  return `
            <figure class="fig" data-figure="${esc(fig.value)}">
              <span class="fig-value">${esc(fig.value)}</span>
              <figcaption>
                <span class="fig-label">${field(fig.label)}</span>${fig.note ? `
                <span class="fig-note">${field(fig.note)}</span>` : ''}
              </figcaption>
            </figure>`;
}

// ---------------------------------------------------------------------------
// The page shell. Every page is the same black room: a way back, one main, and
// the envelope and the LinkedIn mark at the very bottom.
// ---------------------------------------------------------------------------
const INTRO_TOTAL = 4720;   // keep in step with --intro-total in styles.css

// Where the site actually lives. A social scraper is not a browser: it never
// resolves a relative URL, so every card tag has to carry the whole address.
// Written down once here rather than guessed at on five pages.
export const SITE = 'https://aidenleebuilds.github.io';

// The picture an unfurled link shows. 1200x630 is what every scraper crops to;
// anything else gets cut somewhere nobody chose. Regenerate with
// `node tools/card.mjs` after changing a card or any of the words on one.
//
// Most pages share the hub card, deliberately: it carries his name, the three
// statements and four counted results, and a card that only named its own page
// would say less than that. A page earns its own only by having a figure worth
// drawing — which, so far, is Projects.
const SHARE = {
  width: 1200, height: 630,
  image: 'assets/share-card.png',
  byPage: { 'projects.html': 'assets/share-card-projects.png' },
};

function introMarkup() {
  const { words, accentLast, skipLabel } = content.intro;
  // The ring in styles.css is a closed cylinder of four faces, which is what
  // lets the word opposite show through from behind. Four is written into its
  // keyframes, so a fifth word has to be a deliberate change there too.
  if (words.length !== 4) {
    throw new Error(`sync: the hook's ring is built for 4 words, not ${words.length} — `
      + 'update the ring-spin and ring-face keyframes in styles.css to match');
  }
  const spans = words.map((w, i) => `
      <span class="intro-word${accentLast && i === words.length - 1 ? ' accent' : ''}" style="--n:${i}">${esc(w)}</span>`).join('');

  return `
  <div class="intro" data-total="${INTRO_TOTAL}">
    <p class="intro-words" aria-hidden="true">${spans}
    </p>
    <button class="intro-skip" type="button">${esc(skipLabel)}</button>
  </div>`;
}

// Runs before first paint, so the hook is either there from frame one or never
// shown at all. It lives inline — and owns its own removal — so that a reader
// can never be left staring at an overlay because a script failed to arrive.
const INTRO_BOOT = `(function(){
  var r=document.documentElement;
  try{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var back=document.referrer&&new URL(document.referrer).origin===location.origin;
    if(back&&sessionStorage.getItem('al-intro')==='1'&&!location.search.includes('intro=1')) return;
    sessionStorage.setItem('al-intro','1');
  }catch(e){}
  r.classList.add('js-intro');
  function end(){
    r.classList.remove('js-intro');
    var el=document.querySelector('.intro');
    if(el)el.remove();
  }
  addEventListener('DOMContentLoaded',function(){
    var el=document.querySelector('.intro');
    if(!el){end();return;}
    var total=Number(el.dataset.total)||5020;
    var t=setTimeout(end,total);
    function skip(){clearTimeout(t);end();}
    el.querySelector('.intro-skip').addEventListener('click',skip);
    addEventListener('keydown',skip,{once:true});
    addEventListener('pointerdown',skip,{once:true});
  });
})();`;

/** `base` is '' for a page that is fetched from the path it lives at, and '/'
    for one that is not — the 404, which GitHub Pages serves at whatever path
    was asked for. Relative URLs on that page resolve against a folder that
    never existed, so it asks for everything from the root instead.
    `card` is off for the pages no one should ever share: a 404 and the card's
    own source are not places, and should not advertise themselves as such. */
function shell({ slug, file, title, description, body, intro = false, preload = [],
                 base = '', card = true, noindex = false, shortcuts = null }) {
  const canonical = file === 'index.html' ? `${SITE}/` : `${SITE}/${file}`;
  const shareImage = SHARE.byPage[file] ?? SHARE.image;
  const shareAlt = content.share.pages?.[file]?.alt ?? content.share.alt;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="color-scheme" content="dark">${noindex ? `
  <meta name="robots" content="noindex">` : ''}${card ? `
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(content.meta.name)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${SITE}/${shareImage}">
  <meta property="og:image:width" content="${SHARE.width}">
  <meta property="og:image:height" content="${SHARE.height}">
  <meta property="og:image:alt" content="${esc(shareAlt)}">
  <meta name="twitter:card" content="summary_large_image">` : ''}
  <link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${base}assets/fonts/big-shoulders-display-latin.woff2" as="font" type="font/woff2" crossorigin>${preload.map((p) => `
  <link rel="preload" href="${esc(base + p)}" as="image">`).join('')}
  <link rel="stylesheet" href="${base}styles.css">${intro ? `
  <script>${INTRO_BOOT}</script>` : ''}
  <script src="${base}site.js" defer></script>
</head>
<body class="page-${esc(slug)}${shortcuts ? ' has-floats' : ''}">
  <a class="skip" href="#main">Skip to content</a>
${rippleFilter()}  <canvas class="sea" aria-hidden="true"></canvas>
${intro ? introMarkup() : ''}
${body}
${closer()}
  <footer class="reach">
    <div class="wrap reach-row">${content.home.reach.map((r) => `
      <a class="reach-mark" href="${esc(r.href)}" aria-label="${esc(r.label)}"${r.kind === 'linkedin' ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(r.icon, 'icon reach-icon')}${r.text ? `<span class="reach-label">${esc(r.text)}</span>` : ''}</a>`).join('')}
    </div>
  </footer>
${motionToggle()}${shortcuts ? floats(shortcuts) : ''}</body>
</html>
`;
}

/** The one action the whole site is for. Every page ends on it.
    The address below the button is not a link: it is there to be read and
    copied where a mailto: cannot open anything. */
function closer() {
  const { cta } = content.home;
  return `  <section class="closer" aria-label="Contact">
    <div class="wrap closer-wrap">
      <a class="cta" href="${esc(cta.href)}">${esc(cta.label)}</a>
      <p class="cta-note">${esc(cta.address)}</p>
    </div>
  </section>`;
}

/** The two shortcuts that follow you down a room: home in the bottom-left
    corner, back to the top in the bottom-right. The topbar scrolls away and
    the one action waits at the very bottom, so a reader a thousand pixels
    into Experience has nothing within reach — these are that reach.

    They are ordinary anchors. Back-to-top is href="#main", which works with
    no script at all; site.js upgrades it to a scroll to the true top so the
    URL keeps no #main behind it. `home` is a parameter because 404.html is
    served at any path and has to ask from the root. */
/** The filter that makes the waves behave like water.

    feTurbulence draws a field of smooth noise; feDisplacementMap then pushes
    every pixel of the wave layer sideways and up by however much that noise
    says, which turns three smooth ellipses into three rippled, broken-edged
    swells. Nothing else on the page is touched — it is applied to one
    pseudo-element in styles.css, never to the text.

    It has to be inline in each page rather than in a file: a CSS
    `filter: url(...)` pointing at an external SVG is a long-standing hole in
    Safari, and this site is read on phones. It costs about 400 bytes and
    fetches nothing. site.js breathes the frequency; with no script it simply
    holds one shape, which still looks like water. */
function rippleFilter() {
  return `  <svg class="fx" aria-hidden="true" focusable="false" width="0" height="0">
    <filter id="ripple" x="-25%" y="-25%" width="150%" height="150%"
            color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.005 0.013" numOctaves="2"
                    seed="7" result="noise"/>
      <!-- The noise field slides rather than stretching. Breathing
           baseFrequency squashed the field in place, and a sine has no speed
           at its turning points, so the ripple visibly stalled twice a cycle
           before picking up again. Sliding the field at a constant rate never
           stops: feTurbulence is infinite, so an offset simply samples
           further along it and the ripples travel. -->
      <feOffset in="noise" dx="0" dy="0" result="flow"/>
      <feDisplacementMap in="SourceGraphic" in2="flow" scale="110"
                         xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </svg>
`;
}

/** The sea.

    Empty and invisible until site.js gets a WebGL context out of it and adds
    `sea-on` to the root; until then — no script, no WebGL, reduced motion —
    the CSS water in styles.css is what draws, and this canvas is a 40-byte
    element that never paints. Both paths are real and both are kept working.

    In the markup rather than built by script so the fallback can be decided
    in CSS alone, with no flash of one treatment before the other. */

/** The motion switch, in the markup and hidden.

    It cannot work without a script, so it must not be offered without one —
    but its words have to be in the HTML all the same, because `hidden` keeps
    it out of the page a reader sees while leaving it in the page the
    no-script test reads. site.js drops the attribute and wires the click. */
function motionToggle() {
  const m = content.motion;
  return `  <button class="motion-toggle" type="button" hidden
          aria-pressed="false" aria-label="${esc(m.labelOn)}"
          data-on="${esc(m.on)}" data-off="${esc(m.off)}"
          data-label-on="${esc(m.labelOn)}" data-label-off="${esc(m.labelOff)}">
    <span class="motion-mark" aria-hidden="true"></span><span class="motion-word">${esc(m.on)}</span>
  </button>
`;
}

function floats(home = 'index.html') {
  return `  <nav class="floats" aria-label="Page shortcuts">
    <a class="float" href="${esc(home)}">
      <span class="float-icon">${icon('house')}</span>
      <span class="float-label">Home</span>
    </a>
    <a class="float" href="#main" data-to-top>
      <span class="float-icon">${icon('up')}</span>
      <span class="float-label">Top</span>
    </a>
  </nav>
`;
}

/** The bar every page but the front one wears: a way home. */
function topbar(page) {
  return `  <header class="topbar">
    <div class="wrap">
      <a class="home-link" href="index.html"><span class="home-arrow" aria-hidden="true">&#8592;</span><span>${esc(page.backLabel)}</span></a>
    </div>
  </header>`;
}

// ---------------------------------------------------------------------------
// The front page.
// ---------------------------------------------------------------------------
function renderHome(c = content) {
  const { meta, home } = c;
  const says = home.statements.map((line) => {
    const accent = line.trim() === home.accent.trim() ? ' accent' : '';
    return `
          <span class="h1-line${accent}">${esc(line)}</span>`;
  }).join('');

  const doors = home.doors.map((d, i) => door(d, i, d.href)).join('');

  const body = `  <main id="main" class="front">
    <div class="wrap front-wrap">
      <h1 class="front-h1">
        <span class="front-name">${letters(home.name)}</span>
        <span class="front-says">${says}
        </span>
      </h1>

      <ul class="front-proof">${c.proof.map((f) => `
        <li class="chip">
          ${mark(f, 'chip-icon')}
          <span class="chip-text">
            <span class="chip-value">${esc(f.value)}</span>
            <span class="chip-what">${esc(unitOf(f))}</span>
          </span>
        </li>`).join('')}
      </ul>

      <nav class="doors" aria-label="Where to go">${doors}
      </nav>
    </div>
  </main>`;

  return shell({
    slug: 'home',
    file: 'index.html',
    title: `${meta.name} — ${meta.tagline}`,
    description: meta.description,
    body,
    intro: true,
  });
}

// ---------------------------------------------------------------------------
// The charts.
//
// Three kinds, because there are three shapes of truth here: a quantity (flat
// counted squares), a multiple (two bars, one twice the other), and a change of
// mind (the bet beside what shipped). Nothing is drawn that is not stated in
// content.js.
// ---------------------------------------------------------------------------

/** The one bold moment: the bet Spoka dropped, next to the thing it became. */
function pivotChart(c) {
  return `
            <figure class="pivot">
              <div class="pivot-step is-was">
                <p class="pivot-head">${esc(c.fromHead)}</p>
                <p class="pivot-text">${esc(c.from)}</p>
              </div>
              <p class="pivot-arrow" aria-hidden="true">&#8594;</p>
              <div class="pivot-step is-now">
                <p class="pivot-head">${esc(c.toHead)}</p>
                <p class="pivot-text">${esc(c.to)}</p>
              </div>
${c.moved ? `
              <figcaption class="pivot-note">${field(c.moved)}</figcaption>` : ''}
            </figure>`;
}

/** Three named things, each with the icon for what it is.

    The shape is borrowed from the pivot above it — a heading, then cells with
    the same hairline border — because it is doing the pivot's job for a fact
    that has three parts instead of two: it says what a talk or a channel was
    actually about, in the space a sentence listing them would have taken, and
    it stops the two rooms being nothing but a figure and a paragraph.

    A cell with an `href` is a link out; one without is just a label. Both are
    rendered as the same box so a row never reads as half-interactive. */
function trioChart(c) {
  const cells = c.items.map((it) => {
    const inner = `
                  <span class="trio-icon">${icon(it.icon)}</span>
                  <span class="trio-label">${esc(it.label)}</span>`;
    return it.href ? `
                <a class="trio-cell is-link" href="${esc(it.href)}" target="_blank" rel="noopener noreferrer">${inner}
                  <span class="sr-only"> (opens in a new tab)</span>
                </a>` : `
                <div class="trio-cell">${inner}
                </div>`;
  }).join('');

  return `
            <figure class="trio">
              <figcaption class="trio-head">${esc(c.title)}</figcaption>
              <div class="trio-row">${cells}
              </div>
            </figure>`;
}

/** Two bars, the second as many times the first as the fact says. */
function multipleChart(c) {
  const bars = [{ w: 100 / c.times, label: c.before }, { w: 100, label: c.after }];
  return `
            <figure class="multiple">
              <figcaption class="mult-head">
                <span class="mult-icon">${icon(c.icon)}</span>
                <span>${esc(c.title)}</span>
              </figcaption>
              <div class="mult-rows">${bars.map((b, i) => `
                <div class="mult-row"${i === 1 ? ' data-now="true"' : ''}>
                  <span class="mult-label">${esc(b.label)}</span>
                  <span class="mult-track"><span class="mult-bar" style="width:${b.w}%"></span></span>
                </div>`).join('')}
              </div>
              <p class="mult-note">
                <span class="mult-x">${esc(c.value)}</span>
                <span class="mult-span">${esc(c.span)}</span>
              </p>
            </figure>`;
}

const chartOne = (c) => {
  if (c.kind === 'pivot') return pivotChart(c);
  if (c.kind === 'multiple') return multipleChart(c);
  if (c.kind === 'trio') return trioChart(c);
  if (c.kind === 'figure') return `
            <div class="panel-fig">${plate(c.proof)}
            </div>`;
  throw new Error(`sync: no chart of kind “${c.kind}”`);
};

/** A panel may draw more than one thing: Mr. Money's carries both the figure
    its views add up to and the row of what the episodes are about. */
const chart = (c) => {
  if (!c) return '';
  return (Array.isArray(c) ? c : [c]).map(chartOne).join('');
};

// ---------------------------------------------------------------------------
// The rooms behind the doors.
//
// Each room is the same shape: icons for the things in it, then one panel per
// thing. With JS the panels take turns; without it they are simply all there,
// which is why nothing is rendered hidden.
// ---------------------------------------------------------------------------
/** The index of a room, and — since 2026-12-29 — the thing that stays with you
    down it.

    It used to scroll away with everything else, which made the mark it carries
    useless: the row was already gone by the time the second panel was being
    read, so the last state a reader ever saw was the first pick lit. The row
    is sticky now, so the mark is visible for the whole room and the jump to
    any other panel is always one click away.

    The sentinel above it is how the bar knows it is stuck: there is no CSS
    selector for that state, so site.js watches this empty line leave the top
    of the screen and marks the bar, which then tightens up and lays a ground
    under itself so the panels do not run through it. With no JS the row is
    still sticky and still works — it simply never tightens. */
/** What stands for a thing: the organisation's own mark where there is one,
    and the hand-drawn icon everywhere else. Used by the picks row inside a
    room and by the counted figures on the front page.

    A logo is drawn as a MASK filled with currentColor, never as an image.
    Both places speak in one colour at a time — a pick is mute at rest, blue
    on the panel being read, and the board's own black when it fills solid
    under the pointer; a chip is blue — and a flat blue PNG would disappear
    entirely against that third one. Masked, a real logo takes whatever colour
    the drawn icons beside it are taking, so a row stays one row.

    `aria-hidden`, like the icons: the name or the figure is right there. */
function mark(it, cls) {
  if (!it.logo) return `<span class="${cls}">${icon(it.icon)}</span>`;
  return `<span class="${cls} is-logo" aria-hidden="true"`
    + ` style="--logo:url('${esc(it.logo.src)}');aspect-ratio:${it.logo.width}/${it.logo.height}"></span>`;
}

/** One door on the hub. Written once because the front page and the 404 both
    lay out the same three, and a note that appeared on only one of them would
    be a difference nobody meant. `href` differs between the two: the 404 is
    served at paths that never existed, so it asks for everything from the
    root. */
function door(d, i, href, { peek: showPeek = true } = {}) {
  return `
        <a class="door" href="${esc(href)}" data-door="${esc(d.id)}" style="--n:${i}"${
          showPeek && d.shot ? ` data-peek="${esc(d.shot.src)}" data-peek-alt="${esc(d.shot.alt)}"` : ''}>
          <span class="door-icon">${icon(d.icon)}</span>
          <span class="door-label">${esc(d.label)}</span>${d.note ? `
          <span class="door-note">${esc(d.note)}</span>` : ''}
        </a>`;
}

function picks(items, label) {
  return `
      <div class="picks-sentinel" aria-hidden="true"></div>
      <div class="picks-bar">
      <nav class="picks" aria-label="${esc(label)}">${items.map((it, i) => `
        <a class="pick" href="#${esc(it.id)}" id="pick-${esc(it.id)}" style="--n:${i}">
          ${mark(it, 'pick-icon')}
          <span class="pick-name">${esc(it.name)}</span>${it.note ? `
          <span class="pick-note">${esc(it.note)}</span>` : ''}
        </a>`).join('')}
      </nav>
      </div>`;
}

/** Everything that can hang in a panel's second column.

    Five shapes, all of them a `<figure class="panel-media">` so the grid rule
    that gives a panel its second column only has to know one class:
      • `shots`  — slides from one deck, overlapped rather than listed
      • `video`  — a still that becomes the player on click (site.js)
      • `hover`  — a drawn mascot with a second expression under the pointer
      • `href`   — a screenshot of something real, linked to the real thing
      • `caption`— an image that has to say what it is */
function media(m) {
  if (!m) return '';
  // A portrait picture in the full-width media column runs far past the end of
  // the few sentences beside it — Spoka's phone stood 542px against 302px of
  // words — and the panel finishes on a column of black with nothing in it.
  // Tall pictures take a narrower track so the two sides land together. Read
  // off the image's own dimensions rather than named in content.js: the
  // picture already knows its shape, and a new one gets this for free.
  const tall = m.width && m.height && m.height / m.width >= 1.4;
  const cls = `panel-media${m.cutout ? ' is-cutout' : ''}${tall ? ' is-tall' : ''}`;

  if (m.kind === 'stack') {
    // The alt describes both slides, so it rides on the first and the second
    // is marked decorative: two images, one fact, one description.
    return `
            <figure class="${cls} is-stack">${m.shots.map((s, i) => `
              <img class="stack-shot" style="--i:${i}" src="${esc(s.src)}" alt="${i === 0 ? esc(m.alt) : ''}" width="${s.width}" height="${s.height}" loading="lazy" decoding="async">`).join('')}
            </figure>`;
  }

  const img = `<img class="media-img" src="${esc(m.src)}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" loading="lazy" decoding="async">`;

  if (m.video) {
    // The control is a real link to YouTube, so it works with no JS at all;
    // site.js intercepts the click and puts the player here instead. Nothing
    // is fetched from YouTube until someone asks for it.
    const watch = `https://www.youtube.com/watch?v=${m.video.id}`;
    return `
            <figure class="${cls} is-video" data-video="${esc(m.video.id)}" data-video-title="${esc(m.video.title)}">
              ${img}
              <a class="video-play" href="${esc(watch)}" target="_blank" rel="noopener noreferrer">
                <span class="video-play-mark" aria-hidden="true"></span>
                <span class="video-play-label">${esc(m.video.label)}</span>
              </a>
            </figure>`;
  }

  if (m.hover) {
    // The second face is decoration: the alt above already describes the
    // mascot, and a reader who cannot see the swap has lost nothing.
    return `
            <figure class="${cls} has-hover" style="--face: ${m.width} / ${m.height}">
              ${img}
              <img class="face-hover" src="${esc(m.hover.src)}" alt="" aria-hidden="true" width="${m.hover.width}" height="${m.hover.height}" loading="lazy" decoding="async">
            </figure>`;
  }

  const inner = m.href
    ? `<a class="media-link" href="${esc(m.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(m.hrefLabel)}">${img}<span class="sr-only"> (opens in a new tab)</span></a>`
    : img;

  return `
            <figure class="${cls}">
              ${inner}${m.caption ? `
              <figcaption class="media-note">${field(m.caption)}</figcaption>` : ''}
            </figure>`;
}

function renderProjects(c = content) {
  const page = c.pages.projects;
  const body = `${topbar(page)}

  <main id="main" class="place">
    <div class="wrap">
      <h1 class="place-title">${esc(page.title)}</h1>
      <p class="place-lead">${field(page.lead)}</p>
${picks(c.work.map((w) => ({ id: w.id, icon: w.icon, logo: w.logo, name: w.shortTitle ?? w.title, note: w.status })), 'Projects')}

      <div class="panels">${c.work.map((w) => `
        <article class="panel" id="${esc(w.id)}" aria-labelledby="h-${esc(w.id)}">
          <div class="panel-say-col">
            <h2 class="panel-title" id="h-${esc(w.id)}">${esc(w.title)}</h2>
            <p class="panel-meta"><span>${esc(w.context)}</span><span>${esc(w.dates)}</span></p>
            <p class="panel-say">${field(w.short)}</p>${chart(w.chart)}${w.link ? `
            <a class="panel-link" href="${esc(w.link.href)}" target="_blank" rel="noopener noreferrer"><span class="panel-link-label">${esc(w.link.label)}</span><span class="sr-only"> (opens in a new tab)</span></a>` : ''}
          </div>${media(w.media)}
        </article>`).join('')}
      </div>
    </div>
  </main>`;

  return shell({
    slug: 'projects',
    file: 'projects.html',
    shortcuts: 'index.html',
    title: `${page.title} — ${c.meta.name}`,
    description: page.description,
    body,
  });
}

function renderExperience(c = content) {
  const page = c.pages.experience;
  const body = `${topbar(page)}

  <main id="main" class="place">
    <div class="wrap">
      <h1 class="place-title">${esc(page.title)}</h1>
      <p class="place-lead">${field(page.lead)}</p>

${picks(c.experience.map((e) => ({ id: e.id, icon: e.icon, logo: e.logo, name: e.shortOrg ?? (e.org === e.role ? e.role : e.org) })), 'Roles')}

      <div class="panels">${c.experience.map((e) => `
        <article class="panel" id="${esc(e.id)}" aria-labelledby="h-${esc(e.id)}">
          <div class="panel-say-col">
            <h2 class="panel-title" id="h-${esc(e.id)}">${esc(e.role === e.org ? e.org : `${e.role}, ${e.org}`)}</h2>
            <p class="panel-meta"><span>${esc(e.dates)}</span>${e.tag ? `<span class="panel-tag">${field(e.tag)}</span>` : ''}</p>
            <p class="panel-say">${field(e.detail)}</p>${chart(e.chart)}${e.link ? `
            <a class="panel-link" href="${esc(e.link.href)}" target="_blank" rel="noopener noreferrer"><span class="panel-link-label">${esc(e.link.label)}</span><span class="sr-only"> (opens in a new tab)</span></a>` : ''}
          </div>${media(e.media)}
        </article>`).join('')}
      </div>

      <section class="also" aria-labelledby="also-h" data-reveal>
        <h2 class="also-head" id="also-h">${esc(c.headings?.also ?? 'Also building')}</h2>
        <ul class="also-list">${c.alsoBuilding.map((b) => `
          <li><span class="also-name">${esc(b.name)}</span> <span class="also-detail">${field(b.detail)}</span></li>`).join('')}
        </ul>
      </section>
    </div>
  </main>`;

  return shell({
    slug: 'experience',
    file: 'experience.html',
    shortcuts: 'index.html',
    title: `${page.title} — ${c.meta.name}`,
    description: page.description,
    body,
  });
}

function renderAbout(c = content) {
  const page = c.pages.about;
  const { about, meta } = c;
  const body = `${topbar(page)}

  <main id="main" class="place">
    <div class="wrap">
      <h1 class="place-title">${esc(page.title)}</h1>
      <p class="place-lead">${field(page.lead)}</p>

      <div class="panels">
        <article class="panel is-about" id="who">
          <div class="panel-say-col">
            <p class="about-say">${field(about.paragraph)}</p>${about.closing ? `
            <p class="about-closing">${field(about.closing)}</p>` : ''}
            <p class="about-edu">${esc(meta.education.school)}, ${esc(meta.education.degree)}, class of ${esc(meta.education.classOf)}</p>${meta.resume ? `
            <a class="panel-link" href="${esc(meta.resume.src)}" download="${esc(meta.resume.as)}"><span class="panel-link-label">${esc(meta.resume.label)}</span><span class="resume-note">${esc(meta.resume.note)}</span></a>` : ''}
          </div>
          <img class="panel-media portrait" src="${esc(meta.photo.src)}" alt="${esc(meta.photo.alt)}" width="${meta.photo.width}" height="${meta.photo.height}" loading="lazy" decoding="async">
        </article>
      </div>

      <section class="words-block" aria-labelledby="words-h" data-reveal>
        <h2 class="figures-head" id="words-h">How I try to work</h2>
        <ul class="words" data-stagger>${about.guiding.map((g) => `
          <li class="word">
            <span class="word-icon">${icon(g.icon)}</span>
            <span class="word-name">${esc(g.word)}</span>
          </li>`).join('')}
        </ul>
      </section>
${hobbiesBlock(c)}
    </div>
  </main>`;

  return shell({
    slug: 'about',
    file: 'about.html',
    shortcuts: 'index.html',
    title: `${page.title} — ${c.meta.name}`,
    description: page.description,
    body,
    preload: [meta.photo.src],
  });
}

/** The hobbies, as a block inside About me rather than a room of their own.
    Same panel shape as a project or a role, but headed by an icon instead of
    indexed by a picks row — About is one page about him, not a room with a
    table of contents. */
function hobbiesBlock(c) {
  return `
      <section class="hobbies-block" aria-labelledby="hobbies-h" data-reveal>
        <h2 class="figures-head" id="hobbies-h">${esc(c.headings?.hobbies ?? 'Outside of work')}</h2>
        <div class="panels">${c.hobbies.map((h) => `
          <article class="panel is-hobby" id="${esc(h.id)}" aria-labelledby="h-${esc(h.id)}">
            <div class="panel-say-col">
              <h3 class="panel-title" id="h-${esc(h.id)}"><span class="hobby-icon">${icon(h.icon)}</span>${esc(h.title)}</h3>
              <p class="panel-say">${field(h.say)}</p>${h.list ? `
              <ul class="panel-list">${h.list.map((item) => `
                <li><span class="list-name">${esc(item.name)}</span><span class="list-by">${esc(item.by)}</span></li>`).join('')}
              </ul>` : ''}${h.file ? `
              <a class="panel-link" href="${esc(h.file.src)}" download="${esc(h.file.as)}"><span class="panel-link-label">${esc(h.file.label)}</span><span class="resume-note">${esc(h.file.note)}</span></a>` : ''}
            </div>${h.mark ? `
            <img class="hobby-mark" src="${esc(h.mark.src)}" alt="${esc(h.mark.alt)}" width="${h.mark.width}" height="${h.mark.height}" loading="lazy" decoding="async">` : ''}
          </article>`).join('')}
        </div>
      </section>`;
}

/** hobbies.html was a live URL from 2026-12-18 to 2026-12-27. Anyone holding
    the link gets sent on rather than 404'd. No styles, no scripts — it exists
    only to forward, and it says so in case a reader lands with JS off. */
function renderHobbiesRedirect(c = content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hobbies moved — ${esc(c.meta.name)}</title>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="about.html">
  <meta http-equiv="refresh" content="0; url=about.html#hobbies-h">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
</head>
<body>
  <p>The hobbies now live on <a href="about.html#hobbies-h">About me</a>.</p>
</body>
</html>
`;
}

/** The page a wrong URL lands on. GitHub Pages serves this file's body for any
    path it cannot find, WITHOUT redirecting — so the address bar still reads
    /whatever/they/typed, and every relative URL on the page would resolve
    against a folder that does not exist. Hence base '/': the stylesheet, the
    fonts and the doors are all asked for from the root, and the page works the
    same four levels down as it does at the top.

    It is the hub again rather than an apology: the same three doors and the
    same one action, so a dead end costs a reader a glance instead of a visit. */
function render404(c = content) {
  const nf = c.notFound;
  const doors = c.home.doors.map((d, i) => door(d, i, `/${d.href}`, { peek: false })).join('');

  const body = `  <header class="topbar">
    <div class="wrap">
      <a class="home-link" href="/"><span class="home-arrow" aria-hidden="true">&#8592;</span><span>${esc(nf.backLabel)}</span></a>
    </div>
  </header>

  <main id="main" class="front">
    <div class="wrap front-wrap">
      <h1 class="front-h1">
        <span class="front-name">404</span>
        <span class="front-says">
          <span class="h1-line">${esc(nf.heading)}</span>
        </span>
      </h1>

      <p class="front-ask">${esc(nf.say)}</p>

      <nav class="doors" aria-label="Where to go">${doors}
      </nav>
    </div>
  </main>`;

  return shell({
    slug: 'notfound',
    file: '404.html',
    title: `${nf.title} — ${c.meta.name}`,
    description: textOf(nf.say),
    body,
    base: '/',
    card: false,
    noindex: true,
  });
}

/** The frame every share card is shot in: exactly 1200x630, black, and nothing
    outside it. Fixed pixels throughout, deliberately — everywhere else this
    site sizes itself to the screen, but a card has exactly one size, and a
    clamp() against a 1200px viewport would only make that size harder to read
    off the page.

    These are sources, not pages anyone visits: real HTML so a card can be
    opened, checked and re-shot rather than maintained as a binary. */
function cardShell({ title, css, body }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${esc(title)}</title>
  <meta name="robots" content="noindex">
  <link rel="stylesheet" href="styles.css">
  <style>
    html, body { width: ${SHARE.width}px; height: ${SHARE.height}px; margin: 0; padding: 0; overflow: hidden; }
    .card {
      box-sizing: border-box;
      width: ${SHARE.width}px; height: ${SHARE.height}px;
      background: var(--board);
    }
${css}
  </style>
</head>
<body>
${body}
</body>
</html>
`;
}

/** The card every page shares unless it has earned its own. It is the hub's own
    composition, centred like the hub: a reader who sees the card and then the
    page should recognise the second from the first. */
function renderShareCard(c = content) {
  const says = c.home.statements.map((line) => {
    const accent = line.trim() === c.home.accent.trim() ? ' class="accent"' : '';
    return `<span${accent}>${esc(line)}</span>`;
  }).join('<br>');

  const css = `    .hub {
      padding: 0 72px;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center;
    }
    .card-name {
      margin: 0;
      font-family: var(--display); font-weight: 800; text-transform: uppercase;
      font-size: 172px; line-height: 0.88; letter-spacing: 0.005em; color: var(--ink);
    }
    .card-rule { width: 230px; height: 7px; background: var(--blue); margin: 34px 0; }
    .card-says {
      margin: 0;
      font-family: var(--display); font-weight: 800; text-transform: uppercase;
      font-size: 54px; line-height: 1.14; letter-spacing: 0.01em; color: var(--ink);
    }
    .card-says .accent { color: var(--blue); }
    .card-proof {
      margin: 52px 0 0; display: flex; gap: 34px;
      font-family: var(--display); font-weight: 800; text-transform: uppercase;
      font-size: 21px; letter-spacing: 0.07em; color: var(--mute);
    }`;

  const body = `  <div class="card hub">
    <p class="card-name">${esc(c.meta.name)}</p>
    <div class="card-rule"></div>
    <p class="card-says">${says}</p>
    <p class="card-proof">${c.proof.map((f) => `<span>${esc(f.chip)}</span>`).join('')}</p>
  </div>`;

  return cardShell({ title: `Share card — ${esc(c.meta.name)}`, css, body });
}

/** Projects gets its own, because Projects has a figure worth drawing. The
    brief says this site argues with its own numbers rather than listing them,
    and this is that argument made small enough to fit in a feed: a hundred
    squares, one for every 250 views, next to the figure they add up to.

    The squares are drawn by the same plateMark() the rooms use, from the same
    spec — so the card cannot quietly disagree with the page it advertises. */
function renderProjectsShareCard(c = content) {
  const fig = c.proof.find((f) => f.id === 'views');
  const spec = PLATES.views;

  const css = `    .pcard {
      padding: 58px 72px;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .pcard-eyebrow {
      margin: 0;
      font-family: var(--display); font-weight: 800; text-transform: uppercase;
      font-size: 23px; letter-spacing: 0.09em; color: var(--mute);
    }
    /* Spread, not clustered: the squares take the left of the frame and the
       figure the right, so the card fills its width instead of trailing off
       into an empty third nobody chose. */
    .pcard-mid { display: flex; align-items: center; justify-content: space-between; gap: 56px; }
    /* The page's own squares, at the size a feed can actually see. */
    .pcard .plate-mark { --sq: 25px; --sq-gap: 6px; margin: 0; flex: none; }
    .pcard-value {
      margin: 0;
      font-family: var(--display); font-weight: 800;
      font-size: 132px; line-height: 0.82; letter-spacing: 0.01em; color: var(--ink);
    }
    .pcard-label { margin: 20px 0 0; font-size: 26px; line-height: 1.3; max-width: 16ch; color: var(--ink); }
    .pcard-key { margin: 16px 0 0; font-size: 18px; line-height: 1.3; color: var(--mute); }
    .pcard-names {
      margin: 0; display: flex; flex-wrap: wrap; gap: 0.5rem 1.3rem;
      font-family: var(--display); font-weight: 800; text-transform: uppercase;
      font-size: 20px; letter-spacing: 0.06em; line-height: 1.3; color: var(--mute);
    }`;

  const body = `  <div class="card pcard">
    <p class="pcard-eyebrow">${esc(c.meta.name)} &#183; ${esc(c.pages.projects.title)}</p>

    <div class="pcard-mid">
      ${plateMark(spec)}
      <div class="pcard-read">
        <p class="pcard-value">${esc(fig.value)}</p>
        <p class="pcard-label">${esc(textOf(fig.label))}</p>
        <p class="pcard-key">${esc(spec.key)}</p>
      </div>
    </div>

    <p class="pcard-names">${c.work.map((w) => `<span class="chip">${esc(w.title)}</span>`).join('')}</p>
  </div>`;

  return cardShell({ title: `Share card, Projects — ${esc(c.meta.name)}`, css, body });
}

export const PAGES = {
  'index.html': renderHome,
  'projects.html': renderProjects,
  'experience.html': renderExperience,
  'about.html': renderAbout,
};

/** Written out alongside the pages, but not one of them: it is a forward, and
    the suites that walk every page would rightly fail it as a page. */
export const REDIRECTS = {
  'hobbies.html': renderHobbiesRedirect,
};

/** Also written out, also not rooms. The 404 is a real page a reader can land
    on, but it is not part of the site's structure and has no place in the
    suites that walk it; the card is a source file that happens to be HTML. */
export const EXTRAS = {
  '404.html': render404,
  'share-card.html': renderShareCard,
  'share-card-projects.html': renderProjectsShareCard,
};

/** Which card source is shot to which image, for tools/card.mjs and for the
    suite that checks every card on disk. Derived from SHARE so that adding a
    page's own card is one line there and nothing here. */
export const SHARE_CARDS = [
  { source: 'share-card.html', image: SHARE.image },
  ...Object.entries(SHARE.byPage).map(([page, image]) => ({
    source: `share-card-${page.replace(/\.html$/, '')}.html`, image,
  })),
].map((c) => ({ ...c, width: SHARE.width, height: SHARE.height }));

/** Back-compat for callers that only ever wanted the front page. */
export const renderPage = renderHome;

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  for (const [file, render] of Object.entries({ ...PAGES, ...REDIRECTS, ...EXTRAS })) {
    await writeFile(join(root, file), render(content), 'utf8');
    console.log(`wrote ${file}`);
  }
}
