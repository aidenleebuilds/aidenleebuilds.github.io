# Aiden's Portfolio: Build Brief

Run Claude Code from inside ~/Projects/portfolio, then say: "Read BRIEF.md and build Phase 1."

## Goal
A one page portfolio for Aiden Lee, an incoming UC Davis business freshman (class of 2030) who founds and builds with AI.
Visitors: recruiters and investors. They skim fast. They should leave thinking: "driven, reliable, creative, and he actually ships results."
No theme. The thinking is the cool part. Taste over animation.

## Principle (from a design leader who reviewed the plan)
- A theme may frame the work but must never sit in front of it. Nobody clicks through anything to reach the projects.
- All the boldness goes into ONE moment (a great headline or one beautiful chart). Everything else is clean and confident.
- Animation only where it matters most. Too much motion distracts and slows loading.
- Prove "analytical" by showing it: results first, then the reasoning.

## Hard rules
- Static HTML + CSS + JS only. No build step on the host, no npm, no framework. $0 to host (GitHub Pages). No custom domain.
- All words, links and media paths live in one content.js. If the no JS page must repeat the words, generate it from content.js with a tiny node script (sync.mjs), commit the output, and add a test that fails if they drift apart.
- Use ONLY the facts below. Never invent numbers, titles, results or quotes. Anything not approved gets draft: true and shows a visible DRAFT mark on the page. The deploy gate fails while any DRAFT mark remains.
- No phone number. One primary action: email me (mailto). LinkedIn and GitHub are secondary.
- Works with JS off (plain readable column), reduced motion (still frames), 200% text size, and a 390px phone.
- Fast: no heavy libraries, compressed images, system font or one self hosted font.

## Look
- One or two fonts, a minimal palette (neutral plus one accent), generous white space. Beauty through restraint.
- Before any design work (Phase 2 onward), load and follow these skills: impeccable, design-taste-frontend, ui-ux-pro-max. If they are not installed, STOP and tell Aiden to install them (impeccable: github.com/pbakaus/impeccable, taste: github.com/Leonxlnx/taste-skill, UI/UX Pro Max: github.com/nextlevelbuilder/ui-ux-pro-max-skill).
- Look at 3 high end portfolio or company sites, report what was borrowed (structure and restraint only), then recommend.
- Must not resemble any friend's or classmate's site.

## Approved content (the only facts allowed)

Name: Aiden Lee. Email: aidenjl151@gmail.com. Education: University of California, Davis, class of 2030, Business.

One line story (his words): "Servant leader. Business solutions. Real results."
Three guiding words (use to guide every choice, not necessarily displayed): Driven, Punctual, Creative.

Proof strip (numbers only these):
- 25k+ total views, Mr. Money's Business Academy (90+ subscribers)
- 350+ audience at his TEDx talk (100+ YouTube views on the official TEDx account)
- 21 units of blood collected at a blood drive he organized (4 LatinX, 3 African American)
- 100+ students trained as Student Ambassador

Selected work (3), each written consultant style: answer first, problem, approach, how he thought about it (hypothesis, issue tree, how AI was used), impact.
1. Spoka, AI speech therapy startup (Jun. 2026 to present). Founding and developing an AI tool that helps children with at home speech practice. Built a working v1 with Lovable, Claude Code and GitHub that generates practice words and shares a summary with the speech therapist. Works with an SLP who advises and gives feedback.
2. Mr. Money's Business Academy (May 2025 to present). YouTube series explaining business concepts and how to start a business to younger audiences, using popular memes and engaging animations. Covers brand, marketing and more. 90+ subscribers, 25k+ total views.
3. TEDx talk "Dishonest Honesty is Honestly Dishonest" (TEDx Moreau Catholic High School, Mar. 2026). Explored the most common ways people convey distorted truths. 350+ attendees, published on the official TEDx YouTube channel, 100+ views.

Selected experience (only the high impact items):
- Wildlife Protection Startup (Jan. 2026 to present): partnered with a former VP of Marketing at Instagram; building a service that sprays fire retardant around homes; infrastructure gap analysis, go to market strategy, AI prototyped website with live geocoding.
- Bodit, International Marketing Specialist (Jun. 2025 to present): remote, with a Korea based company making AI collars to measure cow health; helped double LinkedIn engagement over 4 months.
- 180 Degrees Consulting (Oct. 2026 to present): mock consulting strategy for Duolingo to improve its math section.
- Organizer, American Red Cross Blood Drive for Minorities (Sep. 20, 2025): promoted by the Hayward City government.
- President, Business Club (Oct. 2024 to May 2026): investing competition that led to registering the school for the Wharton Investment Challenge.
- Private Tutor (Mar. 2025 to present): middle school math, raised grades by several percentage points.
Also building: Comedicate (app helping patients communicate with doctors, 10+ languages), Investing SmartLee (investing blog with a stock market simulator).

## Still needed from Aiden (keep as draft: true until supplied)
- Spoka: the problem in one sentence, starting hypothesis and issue tree, any real results (sessions run, feedback, numbers). Note: "Real results" is in his headline, so this is the most important gap.
- Mr. Money's: what worked, which videos drove the views, channel link.
- TEDx: the central idea in 1 or 2 lines, YouTube link.
- LinkedIn and GitHub URLs, an optional photo, a short About paragraph, the hero subline.
- Fix on his resume wording: "hot to start" should be "how to start", and "Youtube" should be "YouTube".

## Structure (single scrolling page, normal scroll)
1. Hero: headline, one short subline, email button. Makes sense at 0 seconds.
2. Proof strip.
3. Selected work (3 case studies).
4. Experience (high impact only), plus Also building.
5. About and education.
6. Contact: email button again, plus LinkedIn and GitHub.

## How to work
- Search GitHub for similar portfolio patterns before any big piece. Report what you find, then recommend.
- Build in phases. After EACH phase, STOP, show screenshots at 1440x900 and 390x844 (full page), and wait for Aiden's OK:
  1. content.js, sync script, plain no JS page, test, git commit
  2. Hero and the one bold moment (load the design skills first)
  3. Selected work case studies
  4. Experience, about, contact
  5. Polish: reduced motion, 200% text, 390px, keyboard focus, contrast, proofread aloud, remove all DRAFT marks, deploy to GitHub Pages
- Test first: one small node script per phase that proves it in a real browser. Show it failing, then build.
- Git commit after each phase Aiden approves.

## Traps to avoid from day one
- Dev server must send Cache-Control: no-store or Safari shows stale files.
- opacity: 0 still takes clicks, so also set pointer-events: none.
- @keyframes names are global. Give each part its own.
- Never ship placeholder text as if it were real.
