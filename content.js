// Single source of truth for every word, link and media path on this site.
// index.html is GENERATED from this file by tools/sync.mjs — never edit index.html.
//
// draft(...) marks a fact Aiden has not yet approved. Drafts render a visible
// DRAFT mark and block the deploy gate (tools/gate.mjs) until they are resolved.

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
    // Browser tab. Sentence case, like the rest of the page.
    tagline: 'Business, built with AI',
    // The search result underneath it. Assembled from approved words only — his
    // name, his education, and the hero subline he wrote.
    description:
      'Aiden Lee \u2014 first-year business student at UC Davis, class of 2030. '
      + 'I find what doesn\u2019t work, then build with AI until it does.',
    email: 'aidenjl151@gmail.com',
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

  // Signposts, not pages: every link jumps down this same scroll.
  nav: [
    { label: 'Work', href: '#work' },
    { label: 'Experience', href: '#experience' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],

  hero: {
    // Aiden's own words, approved.
    headline: 'Servant leader. Business solutions. Real results.',
    // The tail of the headline carries the accent. Must appear in `headline`.
    accent: 'Real results.',
    subline:
      'First-year business student at UC Davis, class of 2030. I find what doesn’t work, then build with AI until it does.',
    cta: { label: 'Email me', href: 'mailto:aidenjl151@gmail.com' },
  },

  proof: [
    { value: '25k+', label: 'total views on Mr. Money’s Business Academy', note: '90+ subscribers' },
    { value: '350+', label: 'people in the audience at my TEDx talk', note: '100+ views on the official TEDx account' },
    { value: '21', label: 'units of blood collected at a drive I organized', note: '4 units from LatinX donors, 3 from African American donors' },
    { value: '100+', label: 'students trained as Student Ambassador', note: '' },
  ],

  work: [
    {
      id: 'spoka',
      title: 'Spoka',
      context: 'AI speech therapy startup',
      dates: 'Jun. 2026 – present',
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
      media: {
        src: 'assets/spoka-v1.png',
        alt: 'Spoka v1 on a phone: a practice card reading “A bird hid in the bush.” with a “Hear it again” button, and below it a self-rating prompt — “How did that go?” — offering Got it, Close, and Not yet.',
        width: 720,
        height: 1288,
      },
      link: null,
    },
    {
      id: 'mr-moneys',
      title: 'Mr. Money’s Business Academy',
      context: 'YouTube series',
      dates: 'May 2025 – present',
      answer: '25k+ total views and 90+ subscribers, driven mostly by shorts.',
      problem:
        'Younger audiences are not taught how business actually works in a format they will choose to watch.',
      approach:
        'A YouTube series explaining business concepts and how to start a business to younger audiences, using popular memes and engaging animations. Covers brand, marketing and more.',
      thinking:
        'The shorts carried the channel. They worked because the memes and audio were used while they were still trending — reach turned out to be a timing problem more than a content problem.',
      impact: '90+ subscribers, 25k+ total views.',
      media: {
        src: 'assets/mr-money.png',
        alt: 'Mr. Money, the series’ mascot: a smiling gold coin wearing a navy baseball cap with a yellow M.',
        width: 600,
        height: 622,
        // Flat artwork on a white field, not a photograph: drop it onto the
        // paper without a frame instead of printing a white square.
        cutout: true,
      },
      link: { label: 'Watch the channel', href: 'https://www.youtube.com/@Mr.MoneysBusinessAcademy' },
    },
    {
      id: 'tedx',
      title: '“Dishonest Honesty is Honestly Dishonest”',
      context: 'TEDx Moreau Catholic High School',
      dates: 'Mar. 2026',
      answer:
        'Spoke to a 350+ person audience; the talk is published on the official TEDx YouTube channel.',
      problem:
        'The argument: Most of us are not trying to be dishonest. But we tell fabricated truths constantly — half-truths, exaggerated truths and outright false ones — and most of the time we do not recognize them as dishonesty at all.',
      approach: 'Explored the most common ways people convey distorted truths.',
      thinking:
        'In our everyday lives we tend to be dishonest without recognizing it ourselves, either due to a lack of awareness or trying to convince yourself you’re telling the truth. I wanted to shed light onto this so we may recognize it in our own lives easier.',
      impact: '350+ attendees. Published on the official TEDx YouTube channel, 100+ views.',
      media: {
        src: 'assets/tedx-still.jpg',
        alt: 'Aiden Lee on the TEDx stage, hands open mid-sentence, in front of a graffiti-painted board tagged with “integrity”, “transform”, “understand” and “Honest”.',
        width: 700,
        height: 521,
      },
      link: { label: 'Watch the talk', href: 'https://www.youtube.com/watch?v=mfNchIhXreM' },
    },
  ],

  experience: [
    {
      role: 'Co-founder',
      org: 'Wildlife Protection Startup',
      dates: 'Jan. 2026 – present',
      detail:
        'Partnered with a former VP of Marketing at Instagram, building a service that sprays fire retardant around homes. Infrastructure gap analysis, go-to-market strategy, and an AI-prototyped website with live geocoding.',
    },
    {
      role: 'International Marketing Specialist',
      org: 'Bodit',
      dates: 'Jun. 2025 – present',
      detail:
        'Remote, with a Korea-based company making AI collars that measure cow health. Helped double LinkedIn engagement over four months.',
    },
    {
      role: 'Consultant',
      org: '180 Degrees Consulting',
      dates: 'Oct. 2026 – present',
      detail: 'Mock consulting strategy for Duolingo to improve its math section.',
    },
    {
      role: 'Organizer',
      org: 'American Red Cross Blood Drive for Minorities',
      dates: 'Sep. 20, 2025',
      detail: 'Promoted by the Hayward City government.',
    },
    {
      role: 'President',
      org: 'Business Club',
      dates: 'Oct. 2024 – May 2026',
      detail:
        'Ran an investing competition that led to registering the school for the Wharton Investment Challenge.',
    },
    {
      role: 'Founder',
      org: 'Volunteers of the World',
      dates: 'Oct. 2023 – Jan. 2026',
      detail:
        'Nonprofit connecting people to volunteer opportunities. Received its federal EIN.',
    },
    {
      role: 'Private Tutor',
      org: 'Private Tutor',
      dates: 'Mar. 2025 – present',
      detail: 'Middle school math. Raised grades by several percentage points.',
    },
  ],

  alsoBuilding: [
    { name: 'Comedicate', detail: 'An app helping patients communicate with doctors in 10+ languages.' },
    { name: 'Investing SmartLee', detail: 'An investing blog with a stock market simulator.' },
  ],

  about: {
    paragraph:
      'I am a first-year business student at UC Davis, class of 2030. Most of what I do starts the same way: I find something that does not work for the people stuck with it, then build until it does. Right now that means Spoka, an AI speech practice tool built alongside licensed therapists, and a wildlife protection service with a former VP of Marketing at Instagram. I work fast, I show up on time, and I would rather ship a real v1 than describe a perfect one.',
  },

  contact: {
    email: 'aidenjl151@gmail.com',
    links: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aiden-lee-2b21a9345/' },
    ],
  },
};
