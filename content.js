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
    doors: [
      { id: 'projects', label: 'Projects', href: 'projects.html', icon: 'stack' },
      { id: 'experience', label: 'Experience', href: 'experience.html', icon: 'steps' },
      { id: 'about', label: 'About me', href: 'about.html', icon: 'portrait' },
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
      lead: 'First-year business student at UC Davis, class of 2030.',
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

  // Four counted figures. `chip` is the short form the front page reads out,
  // and it is always the value followed by its unit, so the strip can split it
  // and set the number large without a second copy of the words to keep in
  // step. `icon` is the thing the number came from, which is what a reader
  // scanning the strip is actually trying to work out.
  proof: [
    { id: 'views', value: '25k+', chip: '25k+ views', icon: 'play', label: 'total views on Mr. Money’s Business Academy', note: '90+ subscribers' },
    { id: 'audience', value: '350+', chip: '350+ in the audience', icon: 'mic', label: 'people in the audience at my TEDx talk', note: '100+ views on the official TEDx account' },
    { id: 'blood', value: '21', chip: '21 units of blood', icon: 'drop', label: 'units of blood collected at a drive I organized', note: '4 units from LatinX donors, 3 from African American donors' },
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
      short:
        'A talk on how often we tell fabricated truths — half-truths, exaggerated ones, outright false ones — without recognizing any of it as dishonesty.',
      chart: { kind: 'figure', proof: 'audience' },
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
      },
      link: { label: 'Watch the talk', href: 'https://www.youtube.com/watch?v=mfNchIhXreM' },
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
      chart: { kind: 'figure', proof: 'views' },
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
      started: '2026-10',
      dates: 'Oct. 2026 – present',
      icon: 'deck',
      detail: 'Mock consulting strategy for Duolingo to improve its math section.',
    },
    {
      id: 'wildlife',
      role: 'Co-founder',
      org: 'Wildlife Protection Startup',
      started: '2026-01',
      dates: 'Jan. 2026 – present',
      icon: 'house',
      detail:
        'Partnered with a former VP of Marketing at Instagram on a service that sprays fire retardant around homes. I did the infrastructure gap analysis, the go-to-market strategy, and an AI-prototyped website with live geocoding.',
    },
    {
      id: 'red-cross',
      role: 'Organizer',
      org: 'American Red Cross Blood Drive for Minorities',
      started: '2025-09',
      dates: 'Sep. 20, 2025',
      icon: 'drop',
      detail: 'A blood drive promoted by the Hayward City government.',
      chart: { kind: 'figure', proof: 'blood' },
    },
    {
      id: 'bodit',
      role: 'International Marketing Specialist',
      org: 'Bodit',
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
        note: 'Engagement doubled over four months.',
      },
      media: {
        src: 'assets/bodit.png',
        alt: 'A Bodit LinkedIn post on the company\u2019s Kenya business trip \u2014 meetings with KALRO, government representatives and cooperatives \u2014 with a grid of photographs from the trip beneath it.',
        width: 556,
        height: 930,
      },
    },
    {
      id: 'tutor',
      role: 'Private Tutor',
      org: 'Private Tutor',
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
    {
      id: 'music',
      title: 'Music',
      icon: 'note',
      say: 'Mostly J-Pop, with pop and jazz either side of it.',
      list: [
        { name: 'J-Pop', by: 'YOASOBI, Ado, Hey! Say! JUMP' },
        { name: 'Pop', by: 'Bruno Mars' },
        { name: 'Jazz', by: 'Kristofer Maddigan, Frank Sinatra, Seth MacFarlane' },
      ],
    },
    {
      id: 'writing',
      title: 'Writing',
      icon: 'pen',
      say: 'Winner of a 2024 Notable Superior Award for a poem about the moon.',
    },
  ],

  alsoBuilding: [
    { name: 'Comedicate', detail: 'An app helping patients communicate with doctors in 10+ languages.' },
  ],

  about: {
    // Two sentences. The long version lived here until round 3.
    paragraph:
      'I find something that does not work for the people stuck with it, then build until it does. Right now that means Spoka, an AI speech practice tool built with licensed therapists, and many more projects to come.',
    closing: 'I work fast, I show up on time, and I would rather ship a real v1 than describe a perfect one.',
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
