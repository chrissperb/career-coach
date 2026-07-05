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

// Recruiter workspace data — roles across clients, each with a candidate pool.
window.CC_SEED.clients = [
  { id: 'raydar', name: 'Raydar', logoBg: '#0ea5e9', logo: 'Ra', role: 'Staff PM, Platform', openFor: '12 days', candidates: [
    { name: 'Fernando Abreu', score: 91, status: 'Prepping', statusTone: 'blue' },
    { name: 'Priya Nadkarni', score: 88, status: 'Submitted', statusTone: 'green' },
    { name: 'Marcus Lee', score: 79, status: 'Screened', statusTone: 'amber' },
    { name: 'Dana Whitfield', score: 72, status: 'Screened', statusTone: 'amber' },
  ] },
  { id: 'applyi', name: 'Applyi', logoBg: '#16a34a', logo: 'Ap', role: 'RH Business Partner', openFor: '5 days', candidates: [
    { name: 'Tatiane Cardoso', score: 86, status: 'Submitted', statusTone: 'green' },
    { name: 'Bruno Almeida', score: 77, status: 'Prepping', statusTone: 'blue' },
    { name: 'Carla Mendes', score: 68, status: 'Screened', statusTone: 'amber' },
  ] },
  { id: 'steps', name: 'Steps Talent', logoBg: '#7c3aed', logo: 'St', role: 'Engineering Manager', openFor: '20 days', candidates: [
    { name: 'Sunny Patel', score: 84, status: 'Submitted', statusTone: 'green' },
    { name: 'Wei Zhang', score: 81, status: 'Prepping', statusTone: 'blue' },
    { name: 'Olivia Brooks', score: 75, status: 'Screened', statusTone: 'amber' },
  ] },
]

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
