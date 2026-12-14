# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML + CSS + JS, no build step on the host, no npm or framework at runtime. Hosted free on GitHub Pages, no custom domain. All copy, links, and media paths live in a single `content.js`; the no-JS page is generated from it by a small node script (`sync.mjs`), committed, and guarded by a test that fails if the two drift apart.

## Users

Primary: recruiters and hiring managers evaluating Aiden Lee for internships, programs, and roles. Secondary (strong): investors, founders, and potential collaborators looking at his ventures, chiefly Spoka. Both skim fast and arrive with little patience for navigation.

Arrival is mixed and all four paths are real: a link on his resume and applications (reader has already seen the bullet list and needs depth, not repetition), his LinkedIn profile (cold skim, no context), direct email from Aiden (warm, already roughly knows him), and a QR code handed out in person at events (phone-first). Because of the QR and LinkedIn paths, 390px is a primary target, not a fallback.

The visitor should leave thinking: driven, reliable, creative, and he actually ships results.

## Product Purpose

A single scrolling one-page portfolio for Aiden Lee, a first-year UC Davis business student (class of 2030) who founds and builds with AI. Success is one specific action: the visitor emails him. Email is the only primary action; LinkedIn is the one secondary link. There is no phone number, and GitHub is deliberately omitted.

## Positioning

A first-year business student who already founds and ships real products with AI, and who explains his work the way a consultant would: answer first, then the problem, approach, and reasoning. The differentiator is demonstrated analytical thinking on genuine ventures with named partners and real outcomes, not a list of activities.

## Operating Context

One scrolling page, normal scroll, in this order:

1. Hero: headline, one short subline, email button. Must make sense at zero seconds.
2. Proof strip.
3. Selected work: 3 case studies.
4. Experience (high-impact only), plus "Also building".
5. About and education.
6. Contact: email button again, plus LinkedIn and GitHub.

Nobody should have to click through anything to reach the projects.

## Capabilities and Constraints

- Must work with JS off (plain readable column), under reduced motion (still frames), at 200% text size, and at 390px.
- Fast by requirement: no heavy libraries, compressed images, system font or one self-hosted font.
- Only approved facts may appear. Never invent numbers, titles, results, or quotes. Anything unapproved carries `draft: true` and renders a visible DRAFT mark; the deploy gate fails while any DRAFT mark remains.
- Built and approved in phases: (1) content.js + sync script + no-JS page + test, (2) hero and the one bold moment, (3) selected work, (4) experience/about/contact, (5) polish and deploy. Each phase stops for screenshots at 1440x900 and 390x844 and waits for Aiden's approval, then a git commit.
- Test-first per phase: one small node script that proves the phase in a real browser, shown failing before the build.
- Known environment traps: the dev server must send `Cache-Control: no-store` or Safari serves stale files; `opacity: 0` still takes clicks, so pair it with `pointer-events: none`; `@keyframes` names are global, so namespace them per component.
- Must not resemble any friend's or classmate's site.

## Brand Commitments

- Name: Aiden Lee. Email: aidenjl151@gmail.com.
- One-line story, his words: "Servant leader. Business solutions. Real results."
- Three guiding words, used to steer every choice and not necessarily displayed: Driven, Punctual, Creative.
- Case studies are written consultant style: answer first, then problem, approach, how he thought about it (hypothesis, issue tree, how AI was used), impact.
- Binding direction recorded as given, not expanded: no theme that sits in front of the work; all boldness concentrated in one moment; animation only where it matters most; one or two fonts; minimal palette (neutral plus one accent); generous white space.

## Evidence on Hand

Approved facts, the only ones allowed on the page.

Education: University of California, Davis, class of 2030, Business.

Proof numbers (these and no others):
- 25k+ total views on Mr. Money's Business Academy (90+ subscribers)
- 350+ audience at his TEDx talk (100+ YouTube views on the official TEDx account)
- 21 units of blood collected at a blood drive he organized (4 LatinX, 3 African American)
- 100+ students trained as Student Ambassador

Selected work (3):
1. **Spoka**, AI speech therapy startup (Jun. 2026 to present). Founding and developing an AI tool that helps children with at-home speech practice. Built a working v1 with Lovable, Claude Code, and GitHub that generates practice words and shares a summary with the speech therapist. Works with an SLP who advises and gives feedback.
2. **Mr. Money's Business Academy** (May 2025 to present). YouTube series explaining business concepts and how to start a business to younger audiences, using popular memes and engaging animations. Covers brand, marketing, and more. 90+ subscribers, 25k+ total views.
3. **TEDx talk, "Dishonest Honesty is Honestly Dishonest"** (TEDx Moreau Catholic High School, Mar. 2026). Explored the most common ways people convey distorted truths. 350+ attendees, published on the official TEDx YouTube channel, 100+ views.

Selected experience (high-impact only):
- Wildlife Protection Startup (Jan. 2026 to present): partnered with a former VP of Marketing at Instagram; building a service that sprays fire retardant around homes; infrastructure gap analysis, go-to-market strategy, AI-prototyped website with live geocoding.
- Bodit, International Marketing Specialist (Jun. 2025 to present): remote, with a Korea-based company making AI collars to measure cow health; helped double LinkedIn engagement over 4 months.
- 180 Degrees Consulting (Oct. 2026 to present): mock consulting strategy for Duolingo to improve its math section.
- Organizer, American Red Cross Blood Drive for Minorities (Sep. 20, 2025): promoted by the Hayward City government.
- President, Business Club (Oct. 2024 to May 2026): investing competition that led to registering the school for the Wharton Investment Challenge.
- Founder, Volunteers of the World (Oct. 2023 to Jan. 2026): nonprofit connecting people to volunteer opportunities; received its federal EIN.
- Private Tutor (Mar. 2025 to present): middle school math, raised grades by several percentage points.

Also building: Comedicate (app helping patients communicate with doctors, 10+ languages); Investing SmartLee (investing blog with a stock market simulator).

Committed but not yet supplied — Aiden has confirmed all of these exist and will provide them; each stays `draft: true` with a visible DRAFT mark until the real value lands:
- GitHub: deliberately omitted from the page. Aiden has no meaningful public profile, and an empty one linked from a portfolio answers a question nobody asked. Revisit only if a public Spoka repo exists.
- A photo of Aiden. Confirmed: a frame from the TEDx talk, to be placed in `assets/`. Pending the file itself.
- About paragraph and hero subline: drafted from approved facts, reviewed and corrected by Aiden on 2026-12-13. Approved.

No testimonials, pricing, benchmarks, press quotes, or deployment claims exist beyond the above. Do not fabricate any.

Resume corrections to carry into any copy drawn from it: "hot to start" should read "how to start", and "Youtube" should read "YouTube".

## Product Principles

1. **Results first, then the reasoning.** Prove "analytical" by showing it, not by claiming it.
2. **The thinking is the cool part.** No theme, and nothing decorative in front of the work. Taste over animation.
3. **One bold moment.** All the boldness goes into a single place — a great headline or one beautiful chart. Everything else is clean and confident.
4. **Only true things.** Approved facts only; anything unverified ships visibly marked DRAFT or not at all.
5. **One action.** Every section ends pointing at the same door: email him.

## Accessibility & Inclusion

Required and non-negotiable: functional with JS off, `prefers-reduced-motion` honored with still frames, legible at 200% text size, usable at 390px width, full keyboard focus visibility, and sufficient color contrast. Verified in Phase 5 before deploy.
