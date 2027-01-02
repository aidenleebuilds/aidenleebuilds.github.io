// Single source of truth for every word, link and media path on this site.
// The pages are GENERATED from this file by tools/sync.mjs — never edit the HTML.
//
// draft(...) marks a fact Aiden has not yet approved. Drafts render a visible
// DRAFT mark and block the deploy gate (tools/gate.mjs) until they are resolved.
//
// Round 3 (2026-12-18, after Aiden's review with his dad): black ground, a
// four-word hook, and a front page of four doors. The facts below did not
// change — the long prose was cut down, because the charts now carry the
// quantities and the sentences only have to say what the thing is.

export const draft = (text) => ({ draft: true, text });
export const textOf = (value) => (typeof value === 'string' ? value : value.text);
export const isDraft = (value) => typeof value === 'object' && value?.draft === true;

/** Walk the content tree and collect every draft node with its path. */
export function draftNodes(node, path = '', found = []) {
  if (isDraft(node)) {
    found.push({ path, text: node.text });
    return found;
  }
  if (Array.isArray(node)) {
    node.forEach((item, i) => draftNodes(item, `${path}[${i}]`, found));
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      draftNodes(value, path ? `${path}.${key}` : key, found);
    }
  }
  return found;
}

export const content = {
  meta: {
    name: 'Aiden Lee',
    // The browser tab. Short enough that a tab does not cut it.
    tagline: 'Business, built with AI',
    description:
      'Aiden Lee — first-year business student at UC Davis, class of 2030. '
      + 'I find what doesn’t work, then build with AI until it does.',
    email: 'aidenjl151@gmail.com',
    linkedin: 'https://www.linkedin.com/in/aiden-lee-2b21a9345/',
    // The one-pager, not a master resume: the rooms are the long version. The
    // served path is lowercase and hyphenated so the URL carries no %20, and
    // `as` is the name it lands under in a stranger's Downloads folder.
    resume: {
      src: 'assets/aiden-lee-resume.pdf',
      as: 'Aiden Lee Resume.pdf',
      label: 'Download my resume',
      note: 'PDF, one page',
    },
    education: {
      school: 'University of California, Davis',
      degree: 'Business',
      classOf: 2030,
    },
    photo: {
      src: 'assets/aiden-tedx.jpg',
      alt: 'Aiden Lee speaking on stage at TEDx Moreau Catholic High School, mid-gesture beside a slide reading “tbh — to be honest”.',
      width: 1438,
      height: 1132,
    },
  },

  // ---- The hook ----------------------------------------------------------
  // Four words, one at a time, on a blank black screen, then the front page.
  // The last word is the one the headline finishes on, so it arrives already
  // wearing the accent and hands straight off to “Real results.”
  intro: {
    words: ['Communication', 'Time management', 'AI', 'Results'],
    accentLast: true,
    skipLabel: 'Skip',
  },

  // ---- The front page ----------------------------------------------------
  home: {
    name: 'Aiden Lee',
    statements: ['Business solutions.', 'Real results.'],
    accent: 'Real results.',
    // A door says what is behind it. It used to be an icon and a word, which
    // told a reader nothing until they put a pointer on it — and the QR-code
    // path PRODUCT.md calls primary has no pointer at all, so on a phone the
    // hub was three identical rectangles and a guess. The note is the same
    // second line the picks inside each room already carry, moved to the page
    // where the choosing actually happens.
    //
    // Where a note counts something, the count is checked against the room it
    // describes (test/round4-doors-and-address.test.mjs), so a fourth project
    // cannot land while the front page still promises three.
    // `shot` is the peek: reaching for a door lifts a crop of the room behind it
    // and pins it above the door until you leave. It was tried as a permanent
    // picture inside each door on 2026-12-30 and taken out again — three bright
    // rectangles on black read as a card grid and fought the type. Shown only
    // to a reader who reaches, the same picture is a reward rather than clutter,
    // and the hub stays exactly as quiet as Aiden's dad set it.
    //
    // `from` is the picture its room already ships, `src` the small crop cut
    // from it by tools/crop.mjs, and `focus` the object-position that aims the
    // cut. The crop is never requested until a pointer or a focus ring actually
    // arrives, so the hub's own weight does not move.
    doors: [
      { id: 'projects', label: 'Projects', href: 'projects.html', icon: 'stack',
        note: 'Three things I built',
        shot: { from: 'assets/spoka-v1.png', src: 'assets/peek-projects.webp',
                focus: 'center 34%',
                alt: 'A practice word in Spoka: “A bird hid in the bush.”' } },
      { id: 'experience', label: 'Experience', href: 'experience.html', icon: 'steps',
        note: 'Five roles',
        shot: { from: 'assets/duolingo1.png', src: 'assets/peek-experience.webp',
                focus: 'center 22%',
                alt: 'A slide from the Duolingo consulting deck.' } },
      { id: 'about', label: 'About me', href: 'about.html', icon: 'portrait',
        note: 'Davis, class of 2030',
        shot: { from: 'assets/aiden-tedx.jpg', src: 'assets/peek-about.webp',
                focus: 'center 14%',
                alt: 'Aiden Lee mid-sentence on the TEDx stage.' } },
    ],
    // PRODUCT.md gives the site one job: the visitor emails him. Until now the
    // only way to do it was an unlabelled envelope at the foot of the page, so
    // every page now ends on a real button. The address is printed under it
    // because a mailto: on a machine with no mail client set up does nothing
    // at all, silently — a reader on a locked-down work laptop has to be able
    // to copy it instead.
    cta: {
      label: 'Email me',
      href: 'mailto:aidenjl151@gmail.com',
      address: 'aidenjl151@gmail.com',
    },

    // The one secondary link. Email used to sit here too, as an unlabelled
    // envelope; it is the button above now, and two mailto: marks seventy
    // pixels apart only split the one action the page is for.
    //
    // Aiden asked on 2026-12-27 whether this should become a second button
    // reading “Connect with me”. It should not — two buttons at the foot of
    // every page make a reader choose instead of act, and PRODUCT.md gives the
    // site one job. But a bare “in” square is a glyph you have to recognise,
    // so it carries its own words now: labelled, unfilled, visibly second.
    reach: [
      {
        kind: 'linkedin',
        icon: 'linkedin',
        text: 'Connect on LinkedIn',
        label: 'Aiden Lee on LinkedIn',
        href: 'https://www.linkedin.com/in/aiden-lee-2b21a9345/',
      },
    ],
  },

  // ---- The four places ---------------------------------------------------
  pages: {
    projects: {
      title: 'Projects',
      lead: 'Three things I built, and what each one actually did.',
      description:
        'Spoka, an AI speech practice tool built with licensed therapists; a TEDx talk given '
        + 'to 350+; and Mr. Money\u2019s Business Academy, a YouTube series with 25k+ views.',
      backLabel: 'Aiden Lee',
    },
    experience: {
      title: 'Experience',
      lead: 'Where I have worked, and what I did there.',
      description:
        '180 Degrees Consulting, co-founder of a wildlife protection startup, an American '
        + 'Red Cross blood drive, international marketing at Bodit, and private tutoring.',
      backLabel: 'Aiden Lee',
    },
    about: {
      title: 'About me',
      // Aiden's slogan, taken off the bottom of the page and put at the top on
      // 2026-12-29. It used to be the closing line under the paragraph, where
      // it read as an afterthought; it is the first thing said now, and the
      // education fact it displaced still sits under the paragraph in
      // `about-edu`, so nothing was lost by the swap.
      lead: 'I’d rather ship a real v1 than describe a perfect one.',
      description:
        'Aiden Lee is a first-year business student at UC Davis, class of 2030, who finds what '
        + 'does not work for the people stuck with it and then builds until it does.',
      backLabel: 'Aiden Lee',
    },
  },

  // The page a wrong URL lands on. GitHub Pages hands it back for anything it
  // cannot find, still showing the path that was asked for — so it is written
  // to stand on its own, for a reader who has no idea where they are.
  notFound: {
    title: 'Page not found',
    heading: 'That page isn’t here.',
    say: 'The link may be wrong, or the page may have moved. Everything this site '
      + 'does have is one click away.',
    backLabel: 'Aiden Lee',
  },

  // What a link to this site turns into in a message, an email or a post. It is
  // the real first viewport — most readers see the card before they see the
  // site, and some only ever see the card — and it is the one thing here that
  // cannot be corrected after the fact, because a scraper reads it once and
  // keeps it.
  share: {
    alt: 'A black card reading AIDEN LEE over business solutions and real '
      + 'results, with his four counted results along the bottom.',
    // A page whose own figure is worth drawing gets a card of its own. The rest
    // keep the one above on purpose: a card that only named its page would say
    // less than the hub card already does.
    pages: {
      'projects.html': {
        alt: 'A black card: a hundred blue squares, one for every 250 views, '
          + 'beside the figure 25k+, over the names of the three things he built.',
      },
    },
  },

  // Section headings that are not a page title. `hobbies` names the block that
  // used to be a room: Aiden folded it into About me on 2026-12-27.
  headings: {
    also: 'Also building',
    hobbies: 'Hobbies',
  },

  // The motion switch. Its words are here rather than in site.js because a
  // test holds this site to "script adds no words to the page" — the button
  // ships in the markup, hidden, and site.js only reveals and wires it.
  // `on` is what it says while motion is running, `off` once it is down.
  motion: {
    on: 'Reduce motion',
    off: 'Motion off',
    labelOn: 'Reduce motion on this site',
    labelOff: 'Motion reduced. Turn motion back on',
  },

  // Four counted figures. `chip` is the short form the front page reads out,
  // and it is always the value followed by its unit, so the strip can split it
  // and set the number large without a second copy of the words to keep in
  // step. `icon` is the thing the number came from, which is what a reader
  // scanning the strip is actually trying to work out.
  proof: [
    { id: 'views', value: '25k+', chip: '25k+ views', icon: 'play', label: 'total views on Mr. Money’s Business Academy', note: '90+ subscribers' },
    // These two counted facts belong to organisations a stranger already
    // recognises, so the front page shows the real mark rather than a drawn
    // stand-in — Aiden's steer on 2026-12-29. `icon` stays as the fallback
    // for anywhere a logo cannot be drawn.
    { id: 'audience', value: '350+', chip: '350+ in the audience', icon: 'mic', logo: { src: 'assets/mark-tedx.png', width: 300, height: 88 }, label: 'people in the audience at my TEDx talk', note: '100+ views on the official TEDx account' },
    { id: 'blood', value: '21', chip: '21 units of blood', icon: 'drop', logo: { src: 'assets/mark-redcross.png', width: 220, height: 220 }, label: 'units of blood collected at a drive I organized', note: '4 units from LatinX donors, 3 from African American donors' },
    { id: 'students', value: '100+', chip: '100+ students trained', icon: 'people', label: 'students trained as Student Ambassador', note: '' },
  ],

  // ---- Projects ----------------------------------------------------------
  // Reverse-chronological, newest first, keyed and tested the same way the
  // roles are — see the note above `experience`. `short` is what the page
  // says; the longer consultant-style fields are kept because they are
  // approved and true, and because the charts are drawn from them. They are
  // not rendered — Aiden asked for fewer words.
  work: [
    {
      id: 'spoka',
      title: 'Spoka',
      shortTitle: 'Spoka',
      context: 'AI speech therapy startup',
      started: '2026-06',
      dates: 'Jun. 2026 – present',
      icon: 'speech',
      short:
        'An AI tool for the speech practice children do at home, built alongside two licensed therapists. The v1 generates practice words and sends a session summary to the child’s therapist.',
      chart: {
        kind: 'pivot',
        fromHead: 'The bet',
        from: 'Replace expensive in-person sessions.',
        toHead: 'What shipped',
        to: 'A companion for the practice between sessions.',
      },
      answer:
        'Set out to replace expensive in-person speech therapy. Shipped something better aimed: a tool that works alongside licensed therapists on the practice between sessions.',
      problem:
        'Children struggle with at-home speech practice, which costs them retention between therapy sessions.',
      approach:
        'Built a working v1 with Lovable, Claude Code and GitHub. It generates practice words for the child and shares a session summary with their speech therapist.',
      thinking:
        'My starting bet was that the bottleneck was the cost of in-person sessions, so the plan was to replace them. Working with two licensed SLPs moved the target: the gap that mattered was the practice happening between appointments, not the price of the appointment. I shifted Spoka from a replacement to a companion, which is also why v1 simulates practice sessions without recording audio — capture stays gated on legal review before any child’s voice is stored.',
      impact:
        'In beta. v1 fully developed, with two licensed SLPs advising and giving feedback.',
      status: 'In beta',
      media: {
        src: 'assets/spoka-v1.png',
        alt: 'Spoka v1 on a phone: a practice card reading “A bird hid in the bush.” with a “Hear it again” button, and below it a self-rating prompt — “How did that go?” — offering Got it, Close, and Not yet.',
        width: 720,
        height: 1288,
      },
      link: null,
    },
    {
      id: 'tedx',
      title: '“Dishonest Honesty is Honestly Dishonest”',
      shortTitle: 'TEDx talk',
      context: 'TEDx Moreau Catholic High School',
      started: '2026-03',
      dates: 'Mar. 2026',
      icon: 'mic',
      // The three kinds the sentence used to list are drawn below it now, so
      // naming them here as well would say the same thing twice on one screen.
      short:
        'A talk on how often we tell fabricated truths without recognizing any of it as dishonesty.',
      // The real TEDx mark, standing in for the hand-drawn microphone on the
      // picks row. Aiden's steer on 2026-12-29: a logo belongs in the index,
      // where it is doing identification work, not over the panel's own title
      // — which already says TEDx twice, in the context line and the heading.
      logo: {
        src: 'assets/mark-tedx.png',
        width: 300,
        height: 88,
      },
      chart: [
        { kind: 'figure', proof: 'audience' },
        {
          kind: 'trio',
          title: 'The three I took apart',
          items: [
            { icon: 'half', label: 'Half-truths' },
            { icon: 'stretch', label: 'Exaggerated ones' },
            { icon: 'cross', label: 'Outright false ones' },
          ],
        },
      ],
      answer:
        'Spoke to a 350+ person audience; the talk is published on the official TEDx YouTube channel.',
      problem:
        'The argument: Most of us are not trying to be dishonest. But we tell fabricated truths constantly — half-truths, exaggerated truths and outright false ones — and most of the time we do not recognize them as dishonesty at all.',
      approach: 'Explored the most common ways people convey distorted truths.',
      thinking:
        'In our everyday lives we tend to be dishonest without recognizing it ourselves, either due to a lack of awareness or trying to convince yourself you’re telling the truth. I wanted to shed light onto this so we may recognize it in our own lives easier.',
      impact: '350+ attendees. Published on the official TEDx YouTube channel, 100+ views.',
      status: '350+ in the audience',
      media: {
        src: 'assets/tedx-still.jpg',
        alt: 'Aiden Lee on the TEDx stage, hands open mid-sentence, in front of a graffiti-painted board tagged with “integrity”, “transform”, “understand” and “Honest”.',
        width: 700,
        height: 521,
        // The still is the poster frame for the talk itself: click it and the
        // player takes its place, in-page. Nothing from YouTube is fetched
        // until that click — no player, no cookie, no request — so the room
        // stays as fast and as private as it is without it. With no JS the
        // still is simply a photograph and `link` below is how you watch.
        video: {
          id: 'mfNchIhXreM',
          label: 'Play the talk',
          title: '“Dishonest Honesty is Honestly Dishonest” — TEDx Moreau Catholic High School',
        },
      },
      link: { label: 'Watch on YouTube', href: 'https://www.youtube.com/watch?v=mfNchIhXreM' },
    },
    {
      id: 'mr-moneys',
      title: 'Mr. Money’s Business Academy',
      shortTitle: 'Mr. Money’s',
      context: 'YouTube series',
      started: '2025-05',
      dates: 'May 2025 – present',
      icon: 'play',
      short:
        'A YouTube series explaining how business actually works to younger audiences, using memes and animation.',
      chart: [
        { kind: 'figure', proof: 'views' },
        {
          kind: 'trio',
          title: 'What the episodes cover',
          items: [
            { icon: 'tag', label: 'Brand', href: 'https://www.youtube.com/watch?v=MR_bEnEioso' },
            { icon: 'megaphone', label: 'Marketing', href: 'https://www.youtube.com/watch?v=j5_Iy_xqUKU' },
            { icon: 'coin', label: 'Finance', href: 'https://www.youtube.com/watch?v=zgHiqqAtR6c' },
          ],
        },
      ],
      answer: '25k+ total views and 90+ subscribers, driven mostly by shorts.',
      problem:
        'Younger audiences are not taught how business actually works in a format they will choose to watch.',
      approach:
        'A YouTube series explaining business concepts and how to start a business to younger audiences, using popular memes and engaging animations. Covers brand, marketing and more.',
      thinking:
        'The shorts carried the channel. They worked because the memes and audio were used while they were still trending — reach turned out to be a timing problem more than a content problem.',
      impact: '90+ subscribers, 25k+ total views.',
      status: '25k+ views',
      media: {
        src: 'assets/mr-money.png',
        alt: 'Mr. Money, the series’ mascot: a smiling gold coin wearing a navy baseball cap with a yellow M.',
        width: 600,
        height: 622,
        cutout: true,
        // One of the mascot's other drawn expressions, swapped in under the
        // pointer and dropped again the moment it leaves. It is decoration, so
        // it is `aria-hidden` and the alt above keeps describing the mascot;
        // it never loads at all under reduced motion.
        hover: {
          src: 'assets/mr-money-glasses.png',
          width: 600,
          height: 665,
        },
      },
      link: { label: 'Watch the channel', href: 'https://www.youtube.com/@Mr.MoneysBusinessAcademy' },
    },
  ],

  // ---- Experience --------------------------------------------------------
  // Reverse-chronological, newest first — the order Aiden asked for on
  // 2026-12-28, matching the one-pager. `started` is the month the role began
  // and is the sort key: the order is derived and tested, not maintained by
  // hand, so a new role dropped in anywhere lands where it belongs.
  experience: [
    {
      id: '180dc',
      role: 'Consultant',
      org: '180 Degrees Consulting',
      shortOrg: '180 Degrees',
      started: '2026-10',
      dates: 'Oct. 2026 – present',
      icon: 'deck',
      detail: 'Mock consulting strategy for Duolingo to improve its math section.',
      logo: {
        src: 'assets/mark-180.png',
        width: 220,
        height: 153,
      },
      // Two slides from the deck, overlapped rather than stacked: they are one
      // piece of work, and side by side they would cost the room twice the
      // height for the second copy of the same point.
      media: {
        kind: 'stack',
        alt: 'Two slides from the Duolingo deck. The first recommends validating mistake explanations before a broader math rollout, under Situation, Finding and Recommendation. The second scores mistake explanations against a level-aware Daily Refresh on impact, feasibility, evidence and risk, and recommends the first.',
        shots: [
          { src: 'assets/duolingo1.png', width: 1000, height: 567 },
          { src: 'assets/duolingo2.png', width: 1000, height: 563 },
        ],
      },
    },
    {
      id: 'wildlife',
      role: 'Co-founder',
      org: 'Wildlife Protection Startup',
      shortOrg: 'Wildlife',
      started: '2026-01',
      dates: 'Jan. 2026 – present',
      icon: 'house',
      // The company has not announced itself, so the room says so rather than
      // leaving a reader to wonder why there is no name and no link.
      tag: 'In stealth',
      detail:
        'Partnered with a former VP of Marketing at Instagram on a service that sprays fire retardant around homes. I did the infrastructure gap analysis, the go-to-market strategy, and an AI-prototyped website with live geocoding.',
      media: {
        src: 'assets/wildlife.jpg',
        // Named as a mockup in the caption as well as here. The site carries a
        // talk about telling distorted truths; an AI-made render of a service
        // that has not shipped is exactly the image that has to say what it is.
        alt: 'Concept mockup: a drone laying a line of pink fire retardant around a single house on a hillside at dusk, with fire on the slopes behind it.',
        caption: 'Concept mockup, AI-generated.',
        width: 760,
        height: 760,
      },
    },
    {
      id: 'red-cross',
      role: 'Organizer',
      org: 'American Red Cross Blood Drive for Minorities',
      shortOrg: 'Red Cross',
      started: '2025-09',
      dates: 'Sep. 20, 2025',
      icon: 'drop',
      detail: 'A blood drive promoted by the Hayward City government.',
      logo: {
        src: 'assets/mark-redcross.png',
        width: 220,
        height: 220,
      },
      chart: { kind: 'figure', proof: 'blood' },
      media: {
        src: 'assets/redcrossposter.jpg',
        alt: 'The drive’s poster: “Diversify the blood supply — support our community by donating blood”, Saturday September 20 2025, 9:00 AM to 2:00 PM at Glad Tidings International Church, Hayward, with a note that a more diverse blood supply means more precise matches and better care for patients with sickle cell disease.',
        width: 609,
        height: 760,
      },
    },
    {
      id: 'bodit',
      role: 'International Marketing Specialist',
      org: 'Bodit',
      shortOrg: 'Bodit',
      started: '2025-06',
      dates: 'Jun. 2025 – present',
      icon: 'globe',
      detail:
        'Remote, with a Korea-based company making AI collars that measure cow health. Helped double LinkedIn engagement over four months.',
      chart: {
        kind: 'multiple',
        // Two bars with nothing named above them read as decoration. The title
        // and the mark say whose attention is being counted.
        title: 'LinkedIn engagement',
        icon: 'people',
        times: 2,
        before: 'Before',
        after: 'After four months',
        // The sentence under the bars was 'Engagement doubled over four
        // months.' \u2014 the one number in it set at the same size as the words
        // around it. The multiple is the fact, so it is the figure now, and
        // the span it happened over is set between the figure and the prose.
        value: '2\u00d7',
        span: 'over four months',
      },
      link: { label: 'See Farmer\u2019s Hands', href: 'https://farmershands.io/en' },
      media: {
        src: 'assets/bodit.png',
        alt: 'A Bodit LinkedIn post on the company\u2019s Kenya business trip \u2014 meetings with KALRO, government representatives and cooperatives \u2014 with a grid of photographs from the trip beneath it.',
        width: 556,
        height: 930,
        // The post is a real post: the image goes where the post lives.
        href: 'https://www.linkedin.com/company/bodit-/home/',
        hrefLabel: 'Bodit on LinkedIn',
      },
    },
    {
      id: 'tutor',
      role: 'Private Tutor',
      org: 'Private Tutor',
      shortOrg: 'Tutor',
      started: '2025-03',
      dates: 'Mar. 2025 – present',
      icon: 'book',
      detail: 'Middle school math. Raised grades by several percentage points.',
      media: {
        src: 'assets/math.png',
        alt: 'A practice sheet headed \u201cSection 1: Ratios and Proportions\u201d, with worded questions on simplifying ratios, unit rates and proportional reasoning.',
        width: 1262,
        height: 522,
      },
    },
  ],

  // ---- Hobbies -----------------------------------------------------------
  // Aiden's own, supplied 2026-12-18. Same shape as a project or a role: an
  // icon, one or two sentences, and a list where the thing really is a list.
  hobbies: [
    {
      id: 'stocks',
      title: 'Stocks',
      icon: 'trend',
      say: 'I invest in index funds, and I strongly believe in long-term investments.',
    },
    {
      id: 'workout',
      title: 'Workout',
      icon: 'dumbbell',
      say: 'I recently started a push-pull-legs-all routine four days a week, and I run the track at my college campus\u2019s gym every single day.',
    },
    {
      id: 'reading',
      title: 'Reading',
      icon: 'book',
      say: 'The ones I keep going back to.',
      list: [
        { name: 'Atomic Habits', by: 'James Clear' },
        { name: 'How to Win Friends and Influence People', by: 'Dale Carnegie' },
        { name: 'The 7 Habits of Highly Effective People', by: 'Stephen R. Covey' },
        { name: 'One Piece', by: 'Eiichiro Oda' },
      ],
    },
    // Music was here until 2026-12-29, when Aiden took it off.
    {
      id: 'writing',
      title: 'Writing',
      icon: 'pen',
      say: 'Winner of a 2024 Notable Superior Award for a poem about the moon.',
      mark: {
        src: 'assets/mark-acsi.png',
        alt: 'Association of Christian Schools International',
        width: 300,
        height: 85,
      },
      // The claim above is a piece of writing, so the writing itself is one
      // click away rather than described.
      file: {
        src: 'assets/Luna.pdf',
        as: 'Luna — Aiden Lee.pdf',
        label: 'Read “Luna”',
        note: 'PDF',
      },
    },
  ],

  alsoBuilding: [
    { name: 'Comedicate', detail: 'An app helping patients communicate with doctors in 10+ languages.' },
  ],

  about: {
    // Two sentences. The long version lived here until round 3.
    paragraph:
      'I find something that does not work for the people stuck with it, then build until it does. Right now that means Spoka, an AI speech practice tool built with licensed therapists, and many more projects to come.',
    // `closing` was 'I work fast, I show up on time, and I would rather ship a
    // real v1 than describe a perfect one.' It came off on 2026-12-29: its last
    // clause is now the slogan at the top of the page, and saying the same
    // thing twice on one screen only makes the second one sound unsure.
    guiding: [
      { word: 'Driven', icon: 'steps' },
      { word: 'Punctual', icon: 'clock' },
      { word: 'Analytical', icon: 'magnify' },
      { word: 'Collaborative', icon: 'people' },
      { word: 'Creative', icon: 'shapes' },
    ],
  },

  contact: {
    email: 'aidenjl151@gmail.com',
    links: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aiden-lee-2b21a9345/' },
    ],
  },
};
