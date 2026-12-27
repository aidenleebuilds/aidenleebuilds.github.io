---
version: 2
slug: "index-html"
primary_target: "index.html"
related_targets: ["projects.html", "experience.html", "about.html"]
---

# Surface brief — the site

Scope: four pages. A front page of three doors, and a room behind each door
(projects, experience, about me). Hobbies was a fourth door until 2026-12-27, when Aiden folded it
into About me; hobbies.html stays as a redirect so the old link still lands.
Also generated, and not pages in that sense: 404.html, which GitHub Pages serves for any unknown
path and which therefore asks for everything from the root; and share-card.html, the source the
1200x630 preview image is shot from with `node tools/card.mjs`.
Mode: Persuade. Audience: recruiters and club leads who skim, plus investors looking at Spoka.
Job: the visitor emails him. One action, repeated, never competed with.
Proof: four counted figures, three projects, five roles, one thing in progress.
Constraints: static HTML/CSS/JS, no build step, GitHub Pages, content.js is the only source of
words, JS-off must read as a plain column, reduced motion still frames, 200% text, 390px primary.

## Direction contract — round 3 (2026-12-18)

**THESIS:** This site argues with its own numbers instead of listing them, and it says each thing
once. Every figure is drawn as a flat counted plate that carries the quantity in its shape, and
the prose beside it is one or two sentences — because the drawing is already making the argument.
It refuses the student-portfolio default: a warm paper wall of text, a serif headline, a row of
big numbers with small tracked labels above them.

**OWN-WORLD:** Night Board — the chalk board of round 2 with the lights off. Black ground
(#0A0B0D), chalk type (#F2F4F1), one structural blue (#5C8CFF) lifted to carry on black. No
gradients, no third hue, no hairline-and-eyebrow editorial furniture. Hand-inked condensed caps at
display scale; one hand-authored icon geometry — a 48-unit square, 2.5-unit chalk strokes, square
ends — used for the doors, the projects, the roles and the two reach marks alike. Charts are flat
counted squares with their figure set at the end of the mark, never a library's default rendering.

**STORY:** Four words on a black screen name what he is good at. Then his name, the three
statements, and three doors. Behind each door the claim is drawn rather than described. The visitor
understands him in four seconds and emails him from the bottom of whatever page they stopped on.

**FIRST VIEWPORT:** A carousel of four words on black — COMMUNICATION, TIME MANAGEMENT, AI,
RESULTS. One holds the centre square-on while the word just gone sits turned away to its left and
the word next waits turned away to its right, both dimmed to a quarter, so a reader can always see
where they are in the sequence and that it is going somewhere. A step is a second, a quarter of it
moving and three quarters still. The last word is already wearing the accent, and holds the centre
while the overlay leaves — handing off to the front page: his name in hand-inked condensed caps over a blue rule, the three
statements under it with "Real results." in blue, four icon doors in a row, and the envelope and
the LinkedIn mark alone at the very bottom. Nothing else is on the front page.

**FORM:** Challenger, chosen by Aiden on 2026-12-18 after reviewing round 2 with his dad, a UI/UX
designer. The hub-and-rooms structure and the four-word hook are his own steer and knowingly
invert two lines of the original brief (nobody clicks through to reach the projects; animation
only where it matters most). The mitigations are build-time: the hook is skippable by any click or
key, never replays when you come back from a room, is never shown at all under reduced motion or
with JS off, and owns its own removal from an inline script so no reader can be stranded behind it.
SEED REFERENCE: seed:3b96edb8e9851e61

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the
verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

None outstanding. The last one — whether the four counted figures also deserve a presence on the
front page, now that the proof strip lives one click deep inside the rooms — was settled on
2026-12-26: Aiden took the optional proof line, so the four figures read as chips under the ask on
the front page and are drawn as plates inside the rooms.

Raised and deliberately not taken: a resume PDF. Recruiters look for one, but PRODUCT.md gives this
site a single action and a download competes with it. Aiden's call, deferred by him on 2026-12-27.
