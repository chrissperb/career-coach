// Seed data for the Career Coach app — multiple analyses so the signature
// top-right job picker can switch roles (best-fit first).
window.CC_SEED = {
  candidate: 'Fernando Abreu',
  starters: ['Full Mock Interview', 'Tell Me About Yourself', 'Why This Role?', 'Behavioral (STAR)'],

  jobs: [
    {
      id: 'msft', logo: 'MS', logoBg: '#2563eb',
      jobTitle: 'Consulting Project Manager', company: 'Microsoft ISD', location: 'Multiple US Locations',
      jobNumber: '200031739', analyzedOn: '2026-05-04', overallScore: 96,
      verdict: { label: 'Exceptional fit', tone: 'green' },
      summary: 'Exceptional match. Fernando has 10 years of direct experience within Microsoft ISD performing all core responsibilities of this role — deep institutional knowledge, executive relationships, a built AI agent portfolio, and a proven track record in delivery excellence and governance within the exact organization this role serves.',
      bars: [{ label: 'Responsibilities', count: 9, fill: 0.92 }, { label: 'Required Quals', count: 1, fill: 1.0 }, { label: 'Preferred Quals', count: 18, fill: 0.82 }],
      cards: [
        { category: 'responsibility', score: 5, title: 'Establish a robust delivery governance rhythm', resumeExamples: ['10 years as Principal PM driving MCEM governance across ISD', 'WW-ORB and DRM Panelist: active seat at ISD’s global forums', 'Implemented DRM/WW-ORB scheduler globally'], description: 'Owns the operating cadence the role is built around — the rhythm across Sales and Delivery, the governance forums, and the global scheduler.', talkingPoints: ['Frame it around the ISD operating rhythm you already run', 'Cite the DRM panel seat as governance authority'] },
        { category: 'responsibility', score: 5, title: 'Set and uphold delivery standards', resumeExamples: ['YATLite WW Implementation: led global rollout of SQA/TQA standards', 'DME Deal-Delivery Accreditation: designed and maintained the bar'], description: 'Sets the quality bar and keeps it — maps to the SQA/TQA and accreditation work you own.', talkingPoints: ['Lead with YATLite as the standards rollout'] },
        { category: 'preferred', score: 5, title: 'AI / agentic delivery tooling', resumeExamples: ['Built an internal AI agent portfolio for delivery orchestration', 'Drove agentic solutions and AI infusion across workflows'], description: 'A differentiator: hands-on AI agent work directly relevant to where delivery is heading.', talkingPoints: ['Offer to demo the agent portfolio'] },
        { category: 'required', score: 4, title: '10+ years program management', resumeExamples: ['A decade of delivery leadership inside Microsoft ISD'], description: 'Clears the bar comfortably — a decade in the exact org.', talkingPoints: ['State tenure plainly, then pivot to scope'] },
      ],
    },
    {
      id: 'accenture', logo: 'AC', logoBg: '#7c3aed',
      jobTitle: 'Director of Delivery', company: 'Accenture', location: 'Remote · US',
      jobNumber: '744111', analyzedOn: '2026-05-11', overallScore: 81,
      verdict: { label: 'Strong fit', tone: 'blue' },
      summary: 'Strong delivery-leadership alignment; consulting-scale portfolio experience transfers well. Lighter on Accenture-specific frameworks — worth addressing in a tailored résumé.',
      bars: [{ label: 'Responsibilities', count: 7, fill: 0.84 }, { label: 'Required Quals', count: 4, fill: 0.8 }, { label: 'Preferred Quals', count: 11, fill: 0.6 }],
      cards: [
        { category: 'responsibility', score: 4, title: 'Own multi-client delivery portfolios', resumeExamples: ['Ran multi-client ISD portfolios end to end'], description: 'Direct transfer from your ISD portfolio leadership.', talkingPoints: ['Quantify the portfolio scale'] },
        { category: 'required', score: 4, title: 'Consulting delivery leadership', resumeExamples: ['Principal PM in a delivery org'], description: 'Clears the bar.', talkingPoints: [] },
        { category: 'preferred', score: 3, title: 'P&L / commercial ownership', resumeExamples: ['Partial — supported margin targets'], description: 'Present but lighter — prepare one example.', talkingPoints: ['Have a margin story ready'] },
        { category: 'preferred', score: 2, title: 'Accenture MyNav / frameworks', resumeExamples: ['Gap — transferable from MCEM'], description: 'A gap; position MCEM as the equivalent.', talkingPoints: ['Bridge from MCEM to MyNav'] },
      ],
    },
    {
      id: 'anthropic', logo: 'An', logoBg: '#d97706',
      jobTitle: 'Senior PM, AI Programs', company: 'Anthropic', location: 'San Francisco / Remote',
      jobNumber: 'A-0241', analyzedOn: '2026-05-18', overallScore: 74,
      verdict: { label: 'Strong fit', tone: 'blue' },
      summary: 'Your AI agent portfolio and program rigor map well to AI program management. Less direct ML-research adjacency — frame the agent work as the bridge.',
      bars: [{ label: 'Responsibilities', count: 6, fill: 0.78 }, { label: 'Required Quals', count: 3, fill: 0.66 }, { label: 'Preferred Quals', count: 9, fill: 0.7 }],
      cards: [
        { category: 'preferred', score: 5, title: 'Hands-on AI / agentic systems', resumeExamples: ['Built & shipped an internal agent portfolio'], description: 'Your strongest card for this role.', talkingPoints: ['Lead with shipped agents'] },
        { category: 'responsibility', score: 4, title: 'Drive cross-functional programs', resumeExamples: ['Orchestrated WW delivery programs'], description: 'Strong transfer.', talkingPoints: [] },
        { category: 'required', score: 3, title: 'ML / research program exposure', resumeExamples: ['Partial — applied AI, not research'], description: 'Position applied-AI depth as the bridge.', talkingPoints: ['Reframe applied AI as program-relevant'] },
      ],
    },
    {
      id: 'stripe', logo: 'St', logoBg: '#635bff',
      jobTitle: 'Program Lead, Infrastructure', company: 'Stripe', location: 'Remote · US',
      jobNumber: 'JR-9921', analyzedOn: '2026-05-22', overallScore: 63,
      verdict: { label: 'Partial fit', tone: 'amber' },
      summary: 'Program leadership transfers, but the role leans infra/engineering depth your portfolio touches only lightly. A targeted résumé tailor would lift this.',
      bars: [{ label: 'Responsibilities', count: 5, fill: 0.7 }, { label: 'Required Quals', count: 4, fill: 0.5 }, { label: 'Preferred Quals', count: 7, fill: 0.42 }],
      cards: [
        { category: 'responsibility', score: 4, title: 'Lead large technical programs', resumeExamples: ['Global delivery program leadership'], description: 'Transfers well.', talkingPoints: [] },
        { category: 'required', score: 2, title: 'Infrastructure / platform depth', resumeExamples: ['Gap — adjacent, not core'], description: 'The main gap; address head-on.', talkingPoints: ['Be honest, lean on adjacency'] },
      ],
    },
  ],
}

// ── Recruiter (Enterprise) workspace data ──────────────────────────────────
// A boutique IT-staffing firm. Two hubs — Pipeline (openings in their book of
// business) + Talent Pool (candidates they represent) — plus a match matrix.
// Each opening carries a recruiter "Dossier" (panel/HM/end client + intangibles
// + Role Model) that also feeds the candidate's Prep Package.
// Enterprise recruiting firms. Two branded options + a generic access-code firm.
// NOTE: brand colors are tasteful approximations — swap for real palette/logos.
window.CC_SEED.firms = [
  { id: 'applyi',   name: 'Applyi Consultoria', short: 'Applyi', logo: 'Ap', logoBg: '#4f46e5', accent: '#4f46e5', seats: 4, plan: 'Enterprise', password: '@Applyi-Tati',  region: 'Brasil' },
  { id: 'steps',    name: 'Steps Talent',       short: 'Steps',  logo: 'St', logoBg: '#0ea5e9', accent: '#0ea5e9', seats: 6, plan: 'Enterprise', password: '@Steps-Sunny',  region: 'United States' },
  { id: 'onceupon', name: 'Once upon ♻️',       short: 'Once upon ♻️', logo: '♻️', logoBg: '#16a34a', accent: '#16a34a', seats: 2, plan: 'Enterprise', password: '@Onceupon', region: 'Invite only', generic: true },
]
window.CC_SEED.firm = window.CC_SEED.firms[0] // default active firm (overridden at login)

// Talent pool — the candidates the firm represents. matches[roleId] = score.
window.CC_SEED.pool = [
  { id: 'c-fer', name: 'Fernando Abreu', title: 'Principal Program Manager', avatarBg: '#d97706', location: 'Seattle, WA', prep: 'ready', represented: 'May 2026', matches: { 'r-msft': 96, 'r-accn': 81, 'r-anth': 74 } },
  { id: 'c-priya', name: 'Priya Nadkarni', title: 'Engineering Manager', avatarBg: '#7c3aed', location: 'Austin, TX', prep: 'sent', represented: 'Apr 2026', matches: { 'r-anth': 89, 'r-msft': 72, 'r-stripe': 68 } },
  { id: 'c-marcus', name: 'Marcus Lee', title: 'Senior Delivery Lead', avatarBg: '#16a34a', location: 'Remote', prep: 'none', represented: 'Jun 2026', matches: { 'r-accn': 84, 'r-msft': 70 } },
  { id: 'c-dana', name: 'Dana Whitfield', title: 'Technical Product Manager', avatarBg: '#dc2626', location: 'Chicago, IL', prep: 'none', represented: 'Jun 2026', matches: { 'r-stripe': 77, 'r-anth': 63 } },
  { id: 'c-sunny', name: 'Sunny Patel', title: 'Platform Architect', avatarBg: '#2563eb', location: 'Remote', prep: 'ready', represented: 'Mar 2026', matches: { 'r-stripe': 88, 'r-accn': 71 } },
]

// Pipeline — the openings in the firm's book of business.
window.CC_SEED.pipeline = [
  {
    id: 'r-msft', jobTitle: 'Consulting Project Manager', client: 'Microsoft ISD', clientLogo: 'MS', clientBg: '#2563eb',
    location: 'Multiple US Locations', fee: '22% · $48k', stage: 'Submitted', openFor: '12 days',
    dossier: {
      hiringManager: 'Sam Rivera — Director, ISD Delivery',
      panel: [{ name: 'Jane Doe', role: 'Recruiter (internal)' }, { name: 'Sam Rivera', role: 'Hiring Manager' }, { name: 'Priya N.', role: 'Skip-level / Bar Raiser' }],
      endClient: 'Contoso (ISD engagement)',
      roleModelUrl: 'https://www.linkedin.com/in/current-seat-holder',
      roleModelNote: 'Current PM ran the WW-ORB cadence — study how they frame governance wins.',
      intangibles: 'They say "delivery rhythm" but they mean political air-cover across Sales & Delivery. The winner reads the room, not the RACI. Lead with the DRM panel seat; downplay tooling.',
    },
  },
  {
    id: 'r-accn', jobTitle: 'Director of Delivery', client: 'Accenture', clientLogo: 'AC', clientBg: '#7c3aed',
    location: 'Remote · US', fee: '20% · $52k', stage: 'Screening', openFor: '5 days',
    dossier: {
      hiringManager: 'Alex Kim — Managing Director',
      panel: [{ name: 'Alex Kim', role: 'Hiring Manager' }],
      endClient: 'Multiple (portfolio role)',
      roleModelUrl: '',
      roleModelNote: 'No clear incumbent — greenfield leadership hire.',
      intangibles: 'Accenture screens hard for MyNav fluency. Frame MCEM as the equivalent early, or the resume gets filtered before the human sees it.',
    },
  },
  {
    id: 'r-anth', jobTitle: 'Senior PM, AI Programs', client: 'Anthropic', clientLogo: 'An', clientBg: '#d97706',
    location: 'San Francisco / Remote', fee: 'Retained', stage: 'Sourcing', openFor: '3 days',
    dossier: {
      hiringManager: '',
      panel: [],
      endClient: 'Direct hire',
      roleModelUrl: '',
      roleModelNote: '',
      intangibles: '',
    },
  },
  {
    id: 'r-stripe', jobTitle: 'Program Lead, Infrastructure', client: 'Stripe', clientLogo: 'St', clientBg: '#635bff',
    location: 'Remote · US', fee: '18% · $41k', stage: 'Sourcing', openFor: '20 days',
    dossier: {
      hiringManager: 'Wei Zhang — Eng Director',
      panel: [{ name: 'Wei Zhang', role: 'Hiring Manager' }],
      endClient: 'Direct hire',
      roleModelUrl: '',
      roleModelNote: 'Leans infra depth — the pitch has to bridge program leadership to platform fluency.',
      intangibles: '',
    },
  },
]
window.CC_SEED.stageOrder = ['Sourcing', 'Screening', 'Submitted', 'Interviewing', 'Offer']

// ── Classifieds / Classificados ─────────────────────────────────────────────
// Jobs matched to the candidate's résumé skills, laid out as newspaper ads to
// circle (red marker) and run through analysis. Grouped into paper columns.
window.CC_SEED.classifieds = {
  edition: 'Jul 8, 2026',
  basedOn: 'Fernando Abreu · Principal Program Manager',
  skills: ['Delivery governance', 'AI/agentic tooling', 'Program leadership', 'Stakeholder mgmt'],
  listings: [
    { id: 'cl1', title: 'Director, Delivery Excellence', company: 'Slalom', location: 'Seattle / Remote', score: 92, salary: '$180–210k', tags: ['Governance', 'Consulting'], blurb: 'Own the delivery operating rhythm across a multi-client portfolio. MCEM-style cadence a plus.' },
    { id: 'cl2', title: 'Principal TPM, AI Platforms', company: 'Databricks', location: 'Remote · US', score: 88, salary: '$205–240k', tags: ['AI', 'Programs'], blurb: 'Drive cross-functional AI programs from research to GA. Agentic tooling experience valued.' },
    { id: 'cl3', title: 'Head of PMO', company: 'Thoughtworks', location: 'Chicago, IL', score: 84, salary: '$170–195k', tags: ['PMO', 'Leadership'], blurb: 'Stand up and run the PMO for a growing delivery org. Standards, telemetry, accreditation.' },
    { id: 'cl4', title: 'Sr. Program Manager, Cloud', company: 'Snowflake', location: 'Remote', score: 79, salary: '$175–200k', tags: ['Cloud', 'Programs'], blurb: 'Orchestrate WW delivery programs for enterprise cloud migrations. Exec stakeholder fluency.' },
    { id: 'cl5', title: 'Delivery Lead, Public Sector', company: 'Guidehouse', location: 'Washington, DC', score: 71, salary: '$150–175k', tags: ['Delivery', 'GovCon'], blurb: 'Lead delivery for federal engagements. Clearance-eligible preferred; governance heavy.' },
    { id: 'cl6', title: 'Group PM, Platform Ops', company: 'Twilio', location: 'Remote · US', score: 68, salary: '$185–215k', tags: ['Platform', 'Ops'], blurb: 'Own the operating cadence for platform reliability programs. Data-driven, KPI-led.' },
    { id: 'cl7', title: 'Engagement Director', company: 'Publicis Sapient', location: 'Boston / Remote', score: 64, salary: '$190–220k', tags: ['Consulting', 'P&L'], blurb: 'Own client relationships + delivery P&L. Commercial acumen and delivery rigor.' },
    { id: 'cl8', title: 'Technical Program Lead', company: 'Coinbase', location: 'Remote', score: 58, salary: '$180–205k', tags: ['Fintech', 'Programs'], blurb: 'Ship complex cross-team programs in a fast-moving fintech. Ambiguity-tolerant.' },
  ],
}

// ── The Engine Room — public transparency payload ──────────────────────────
// One pre-aggregated, public-safe blob (no per-user data). Numbers refresh
// ~every 45 min server-side; the UI reads updatedAt to show "as of …".
window.CC_SEED.engine = {
  updatedAt: 'Jul 8, 2026 · 2:15 PM UTC',
  cadenceMin: 45,
  visitors: {
    today: 312, week: 2148,
    countries: [
      { code: 'US', flag: '🇺🇸', name: 'United States', pct: 38 },
      { code: 'BR', flag: '🇧🇷', name: 'Brasil', pct: 24 },
      { code: 'IN', flag: '🇮🇳', name: 'India', pct: 11 },
      { code: 'GB', flag: '🇬🇧', name: 'United Kingdom', pct: 8 },
      { code: 'CA', flag: '🇨🇦', name: 'Canada', pct: 6 },
    ],
    referrers: [
      { label: 'LinkedIn', icon: 'linkedin', pct: 46 },
      { label: 'WhatsApp', icon: 'send', pct: 22 },
      { label: 'Direct', icon: 'compass', pct: 19 },
      { label: 'Search', icon: 'search', pct: 13 },
    ],
    devices: { mobile: 61, desktop: 34, tablet: 5 },
  },
  work: {
    totals: { analyses: 4821, resumes: 1930, websites: 612, interviews: 3344 },
    tokensBurned: 812_400_000,
    // Daily analyses since Mar 9, 2026 — sparkline/tally (most recent last).
    daily: [12, 18, 9, 22, 31, 27, 40, 35, 52, 44, 61, 58, 73, 66, 80, 71, 65, 88, 94, 77, 102, 96, 110, 121, 108, 133, 127, 140, 118, 152],
  },
  tank: {
    funded: 20.00, spent: 2.58, currency: 'USD',
    // healthy | low | refilled — driven by remaining/funded ratio + recent top-up
    lastRefill: null,
  },
  donations: [
    { name: 'Marina', amount: 20, quote: 'The post-its got me through. Filling the tank forward. 🧡', when: 'Jul 2' },
    { name: 'Devon', amount: 5, quote: 'A coffee for the next person in line.', when: 'Jun 28' },
    { name: 'Aisha', amount: 50, quote: '', when: 'Jun 21' },
    { name: 'Lucas', amount: 15, quote: 'Voltei pra pagar adiante. Obrigado!', when: 'Jun 18' },
  ],
}

// Question cue cards (themed by category, exactly as the shipped app) + pinned
// interviews for the rolodex tracker.
window.CC_SEED.cueThemes = {
  'Success & Impact':  { bg: '#fefce8', strip: '#fbbf24', ink: '#78350f', sub: '#92400e' },
  'Role & Environment':{ bg: '#f0fdf4', strip: '#4ade80', ink: '#166534', sub: '#15803d' },
  'Team & Culture':    { bg: '#fdf4ff', strip: '#c084fc', ink: '#581c87', sub: '#6b21a8' },
  'Role-Specific':     { bg: '#eff6ff', strip: '#60a5fa', ink: '#1e40af', sub: '#1d4ed8' },
}
window.CC_SEED.questions = [
  { category: 'Success & Impact', question: 'Walk me through the delivery-governance rhythm you built and the impact it had.', why: 'They’ll probe for measurable outcomes — have the DRM/WW-ORB numbers ready.', pinned: true },
  { category: 'Success & Impact', question: 'Tell me about a delivery that was off-track. How did you turn it around?', why: 'Shows ownership under pressure.' },
  { category: 'Role & Environment', question: 'How do you set and uphold quality standards across distributed teams?', why: 'Maps to the SQA/TQA standards work.', pinned: true },
  { category: 'Role & Environment', question: 'What does a healthy operating cadence look like to you?', why: 'Connect to the ISD operating rhythm.' },
  { category: 'Team & Culture', question: 'How do you build trust with executive stakeholders quickly?', why: 'They want to see relationship capital.' },
  { category: 'Team & Culture', question: 'Describe a time you influenced without authority.', why: 'Classic behavioral — use STAR.' },
  { category: 'Role-Specific', question: 'Tell me about your AI agent portfolio and how it changed delivery.', why: 'Your differentiator — lead with shipped agents.', pinned: true },
  { category: 'Role-Specific', question: 'How would you bring agentic tooling into this org responsibly?', why: 'Show judgment, not just enthusiasm.' },
]
window.CC_SEED.interviews = [
  { id: 'i1', company: 'Microsoft ISD', logoBg: '#2563eb', logo: 'MS', jobTitle: 'Consulting Project Manager', date: 'Jun 18, 2026', duration: '24m 12s', candidateName: 'Fernando Abreu', panel: [{ name: 'Jane Doe', role: 'Recruiter' }, { name: 'Sam Rivera', role: 'Hiring Manager' }], client: 'Contoso' },
  { id: 'i2', company: 'Accenture', logoBg: '#7c3aed', logo: 'AC', jobTitle: 'Director of Delivery', date: 'Jun 12, 2026', duration: '31m 40s', candidateName: 'Fernando Abreu', panel: [{ name: 'Alex Kim', role: 'Panel Interviewer' }] },
  { id: 'i3', company: 'Anthropic', logoBg: '#d97706', logo: 'An', jobTitle: 'Senior PM, AI Programs', date: 'Jun 5, 2026', duration: '18m 05s', candidateName: 'Fernando Abreu', panel: [{ name: 'Priya N.', role: 'Skip-level / Bar Raiser' }] },
]

// ── Pay It Forward: The Career Chronicle (newspaper) + Hall of Fame ──
window.CC_SEED.chronicle = {
  name: 'The Career Chronicle',
  motto: 'All the jobs fit to land',
  issues: [
    { id: '2026-07', date: 'July 2, 2026', vol: 'Vol. II', no: 'No. 128', stories: [
      { name: 'Marina Duarte', initials: 'MD', avatarBg: '#7c3aed', jobTitle: 'Senior Product Designer', company: 'Shopify', landed: 'Jun 28, 2026', linkedin: '#', circled: true, quote: '“After 214 days of searching, the post-its finally paid off.”' },
      { name: 'Devon Carter', initials: 'DC', avatarBg: '#0ea5e9', jobTitle: 'Staff Engineer', company: 'Atlassian', landed: 'Jun 25, 2026', linkedin: '#', quote: '“Rehearsed the mock interview nine times. Worth it.”' },
      { name: 'Aisha Okonkwo', initials: 'AO', avatarBg: '#16a34a', jobTitle: 'Data Science Manager', company: 'Spotify', landed: 'Jun 21, 2026', linkedin: '#', circled: true, hof: false, quote: '“The prep dossier read my panel like a book.”' },
      { name: 'Lucas Ferreira', initials: 'LF', avatarBg: '#d97706', jobTitle: 'Engenheiro de Plataforma', company: 'Nubank', landed: 'Jun 18, 2026', linkedin: '#', quote: '“Voltei para pagar adiante. Próximo da fila, é sua vez.”' },
      { name: 'Grace Lin', initials: 'GL', avatarBg: '#dc2626', jobTitle: 'Program Manager', company: 'Apple', landed: 'Jun 15, 2026', linkedin: '#', circled: true, hof: true, quote: '“From layoff to Cupertino in five months.”' },
      { name: 'Tomás Rivera', initials: 'TR', avatarBg: '#2563eb', jobTitle: 'Delivery Lead', company: 'Globant', landed: 'Jun 10, 2026', linkedin: '#', quote: '“Donated my first week’s coffee budget. Pay it forward.”' },
    ] },
    { id: '2026-06', date: 'June 4, 2026', vol: 'Vol. II', no: 'No. 127', stories: [
      { name: 'Priya Nadkarni', initials: 'PN', avatarBg: '#7c3aed', jobTitle: 'Engineering Manager', company: 'Netflix', landed: 'May 30, 2026', linkedin: '#', circled: true, hof: true, quote: '“The rolodex kept my six panels straight.”' },
      { name: 'Sam Whitfield', initials: 'SW', avatarBg: '#16a34a', jobTitle: 'Solutions Architect', company: 'Databricks', landed: 'May 22, 2026', linkedin: '#', quote: '“96% match. The gauge doesn’t lie.”' },
      { name: 'Carla Mendes', initials: 'CM', avatarBg: '#d97706', jobTitle: 'Gerente de RH', company: 'Itaú', landed: 'May 17, 2026', linkedin: '#', quote: '“Do análise ao sim em seis semanas.”' },
    ] },
    { id: '2026-05', date: 'May 7, 2026', vol: 'Vol. II', no: 'No. 126', stories: [
      { name: 'Wei Zhang', initials: 'WZ', avatarBg: '#0ea5e9', jobTitle: 'Sports Analytics Lead', company: 'NBA', landed: 'Apr 29, 2026', linkedin: '#', circled: true, hof: true, quote: '“Courtside data. Dream job, literally.”' },
      { name: 'Olivia Brooks', initials: 'OB', avatarBg: '#dc2626', jobTitle: 'UX Researcher', company: 'Duolingo', landed: 'Apr 20, 2026', linkedin: '#', quote: '“The cue cards were my secret weapon.”' },
    ] },
    { id: '2025-11', date: 'November 5, 2025', vol: 'Vol. I', no: 'No. 120', stories: [
      { name: 'Fernando Abreu', initials: 'FA', avatarBg: '#d97706', jobTitle: 'Principal Program Manager', company: 'Microsoft', landed: 'Oct 28, 2025', linkedin: '#', circled: true, hof: true, quote: '“I built this platform on my own comeback. It works.”' },
    ] },
  ],
}
window.CC_SEED.hallOfFame = [
  { name: 'Grace Lin', company: 'Apple', industry: 'Tech', date: 'Jun 2026', avatarBg: '#dc2626', initials: 'GL' },
  { name: 'Priya Nadkarni', company: 'Netflix', industry: 'Entertainment', date: 'May 2026', avatarBg: '#7c3aed', initials: 'PN' },
  { name: 'Wei Zhang', company: 'NBA', industry: 'Sports', date: 'Apr 2026', avatarBg: '#0ea5e9', initials: 'WZ' },
  { name: 'Marcus Lee', company: 'Nike', industry: 'Retail', date: 'Mar 2026', avatarBg: '#16a34a', initials: 'ML' },
  { name: 'Dana Kim', company: 'JPMorgan', industry: 'Banking', date: 'Feb 2026', avatarBg: '#2563eb', initials: 'DK' },
  { name: 'Rafael Souza', company: 'Nintendo', industry: 'Gaming', date: 'Jan 2026', avatarBg: '#dc2626', initials: 'RS' },
  { name: 'Fernando Abreu', company: 'Microsoft', industry: 'Tech', date: 'Oct 2025', avatarBg: '#d97706', initials: 'FA' },
]
// Big-brand list that triggers the Hall of Fame moment on report.
window.CC_SEED.hofBrands = ['Apple', 'Microsoft', 'Google', 'Amazon', 'Tesla', 'Meta', 'NBA', 'NFL', 'MLB', 'JPMorgan', 'Visa', 'Mastercard', 'Capital One', 'Nike', 'Adidas', 'Netflix', 'Nintendo', 'Disney', 'Ferrari']

// PrepPackageOverlay reads these top-level fields — mirror the first job.
Object.assign(window.CC_SEED, {
  jobTitle: window.CC_SEED.jobs[0].jobTitle,
  company: window.CC_SEED.jobs[0].company,
  jobNumber: window.CC_SEED.jobs[0].jobNumber,
  overallScore: window.CC_SEED.jobs[0].overallScore,
  summary: window.CC_SEED.jobs[0].summary,
})
