// v3 module payloads — Recruiter Mode (Enterprise), The Engine Room, Classifieds.
// Shapes mirror templates/handoff_v3_modules/reference/seed.jsx. Each module
// consumes ONE pre-aggregated payload: recruiter data is firm-scoped demo seed
// (real per-firm auth/data is a later phase); the Engine Room payload is
// public-safe (never any per-user data) and will be replaced by the ~45-min
// aggregation endpoint when that backend lands; Classifieds listings are the
// candidate-matched feed placeholder.

// ── Recruiter (Enterprise) ──────────────────────────────────────────────────
// NOTE: brand colors are tasteful approximations — swap for real palettes/logos.
// Passwords are demo placeholders; production wires real per-firm auth + seats.
export const FIRMS = [
  { id: 'applyi', name: 'Applyi Consultoria', short: 'Applyi', logo: 'Ap', logoBg: '#4f46e5', accent: '#4f46e5', seats: 4, plan: 'Enterprise', password: '@Applyi-Tati', region: 'Brasil' },
  { id: 'steps', name: 'STEPS', short: 'STEPS', logo: 'ST', logoBg: '#0ea5e9', accent: '#0ea5e9', seats: 6, plan: 'Enterprise', password: '@Steps-Sunny', region: 'US West Region' },
  { id: 'fleetforce', name: 'Fleet Force Solutions', short: 'Fleet Force', logo: 'FF', logoBg: '#1e3a8a', accent: '#1e3a8a', seats: 6, plan: 'Enterprise', password: '@FleetForce-Tony', region: 'US East Region' },
  { id: 'onceupon', name: 'Once upon ♻️', short: 'Once upon ♻️', logo: '♻️', logoBg: '#16a34a', accent: '#16a34a', seats: 2, plan: 'Enterprise', password: '@Onceupon', region: 'Invite only', generic: true },
]

// Talent pool — candidates the firm represents. matches[roleId] = score.
export const POOL = [
  { id: 'c-fer', name: 'Fernando Abreu', title: 'Principal Program Manager', avatarBg: '#d97706', location: 'Seattle, WA', prep: 'ready', represented: 'May 2026', matches: { 'r-msft': 96, 'r-accn': 81, 'r-anth': 74 } },
  { id: 'c-priya', name: 'Priya Nadkarni', title: 'Engineering Manager', avatarBg: '#7c3aed', location: 'Austin, TX', prep: 'sent', represented: 'Apr 2026', matches: { 'r-anth': 89, 'r-msft': 72, 'r-stripe': 68 } },
  { id: 'c-marcus', name: 'Marcus Lee', title: 'Senior Delivery Lead', avatarBg: '#16a34a', location: 'Remote', prep: 'none', represented: 'Jun 2026', matches: { 'r-accn': 84, 'r-msft': 70 } },
  { id: 'c-dana', name: 'Dana Whitfield', title: 'Technical Product Manager', avatarBg: '#dc2626', location: 'Chicago, IL', prep: 'none', represented: 'Jun 2026', matches: { 'r-stripe': 77, 'r-anth': 63 } },
  { id: 'c-sunny', name: 'Sunny Patel', title: 'Platform Architect', avatarBg: '#2563eb', location: 'Remote', prep: 'ready', represented: 'Mar 2026', matches: { 'r-stripe': 88, 'r-accn': 71 } },
]

// Pipeline — the openings in the firm's book of business.
export const PIPELINE = [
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
    dossier: { hiringManager: '', panel: [], endClient: 'Direct hire', roleModelUrl: '', roleModelNote: '', intangibles: '' },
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
export const STAGE_ORDER = ['Sourcing', 'Screening', 'Submitted', 'Interviewing', 'Offer']

// ── The Engine Room — public transparency payload ───────────────────────────
// One pre-aggregated, public-safe blob (no per-user data). Numbers refresh
// ~every 45 min server-side; the UI reads updatedAt to show "as of …".
export const ENGINE = {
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
    daily: [12, 18, 9, 22, 31, 27, 40, 35, 52, 44, 61, 58, 73, 66, 80, 71, 65, 88, 94, 77, 102, 96, 110, 121, 108, 133, 127, 140, 118, 152],
  },
  tank: {
    funded: 20.00, spent: 2.58, currency: 'USD',
    lastRefill: null, // healthy | low | critical driven by remaining ratio; 'refilled' by a recent top-up
  },
  donations: [
    { name: 'Marina', amount: 20, quote: 'The post-its got me through. Filling the tank forward. 🧡', when: 'Jul 2' },
    { name: 'Devon', amount: 5, quote: 'A coffee for the next person in line.', when: 'Jun 28' },
    { name: 'Aisha', amount: 50, quote: '', when: 'Jun 21' },
    { name: 'Lucas', amount: 15, quote: 'Voltei pra pagar adiante. Obrigado!', when: 'Jun 18' },
  ],
}

// ── Classifieds / Classificados ─────────────────────────────────────────────
// Jobs matched to the candidate's résumé skills. Hidden `score` is used only
// for ordering/analysis — never shown on the ad.
export const CLASSIFIEDS = {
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
