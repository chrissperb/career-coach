// Shared cue-card vocabulary so the Interview Prep carousel/fullscreen view and the
// Prep Package's pinned section render questions identically.
//
// A question carries two orthogonal tags from the match-grounded engine:
//   • category (band)  — Strengths | Growth | Gaps → drives the post-it COLOR,
//     carried straight over from the Job Match score bands (green/blue/amber).
//   • topic (theme)    — Success & Impact | Role & Environment | Team & Culture |
//     Role-Specific → the meaningful LABEL of what the question is about.
// The card eyebrow meshes both, e.g. "Strength · Success & Impact".

export const questionsKey = id => `interviewer_questions_${id}`
export const pinsKey = id => `interviewer_pins_${id}`

// Band → ordering and short label (drives the eyebrow text + sort, NOT the color).
export const QUESTION_CATEGORY_ORDER = ['Strengths', 'Growth', 'Gaps']
export const QUESTION_LABELS = { Strengths: 'Strength', Growth: 'Growth', Gaps: 'Gap' }

// Post-it COLOR comes from the question's topic (theme) — the four buckets the
// engine tags every question with — so the board always shows the full spread of
// colors, echoing the Job Match post-it palette. (Coloring by match band instead
// collapses a strong candidate's board to all-green, since for a high match
// nearly every item scores as a Strength.)
export const QUESTION_THEMES = {
  'Success & Impact':   { bg: '#fefce8', strip: '#fbbf24', inkMed: '#78350f', inkLight: '#92400e', divider: '#fde68a' },
  'Role & Environment': { bg: '#f0fdf4', strip: '#4ade80', inkMed: '#166534', inkLight: '#14532d', divider: '#bbf7d0' },
  'Team & Culture':     { bg: '#fdf4ff', strip: '#c084fc', inkMed: '#581c87', inkLight: '#6b21a8', divider: '#e9d5ff' },
  'Role-Specific':      { bg: '#eff6ff', strip: '#60a5fa', inkMed: '#1e3a8a', inkLight: '#1e40af', divider: '#bfdbfe' },
}
export const DEFAULT_QUESTION_THEME = QUESTION_THEMES['Success & Impact']

// The free-trial Edge Function can lag the app and return questions WITHOUT a
// `topic` (it predates the topic tag). Without a fallback every card would hit
// the default theme and the whole board goes one color. So when `topic` is
// missing, infer it from what the question is actually about — which varies by
// subject even when every item is a Strength — keeping the board multi-color.
const TOPIC_RULES = [
  ['Team & Culture',     /\b(team|teams|manager|managers|report(s|ing)?\b|reports? to|skip[- ]?level|peer|colleague|culture|values|stakeholder|collaborat|dynamic|who (i|you|we)|people|mentor|leadership)\b/i],
  ['Role & Environment', /\b(industr|customer|client|user|day[- ]to[- ]day|environment|process|workflow|tooling|tool(s| )|tech stack|product|market|deliver|operat|roadmap|systems?)\b/i],
  ['Success & Impact',   /\b(success|impact|measur|metric|kpi|goal|target|outcome|result|priorit|first (30|60|90|six|three)|6[- ]?12 months|first year|expectation|look like|the bar|excel|thrive|great in this)\b/i],
]
export function topicOf(q) {
  if (q?.topic && QUESTION_THEMES[q.topic]) return q.topic
  // Pre-rebuild cards stored the theme in `category` — honor it if so.
  if (q?.category && QUESTION_THEMES[q.category]) return q.category
  const text = `${q?.question || ''} ${q?.why || ''}`
  for (const [topic, re] of TOPIC_RULES) if (re.test(text)) return topic
  return 'Role-Specific'
}

export const themeFor = q => QUESTION_THEMES[topicOf(q)] || DEFAULT_QUESTION_THEME

export function sortByCategory(a, b) {
  const ia = QUESTION_CATEGORY_ORDER.indexOf(a.category)
  const ib = QUESTION_CATEGORY_ORDER.indexOf(b.category)
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
}

// "Strength · Success & Impact" — band first, then the theme (which drives the
// color). The band is only prefixed when `category` is a real Strengths/Growth/
// Gaps band; a stale card whose `category` holds a topic name (or that matches
// the topic) shows just the single theme, never "Role-Specific · Role-Specific".
export function cueEyebrow(q, t = (x => x)) {
  const topic = t(topicOf(q))
  const band = QUESTION_CATEGORY_ORDER.includes(q?.category)
    ? t(QUESTION_LABELS[q.category] || q.category)
    : ''
  return band && band !== topic ? `${band} · ${topic}` : topic
}

export function loadPins(id) {
  try {
    const parsed = JSON.parse(localStorage.getItem(pinsKey(id)) || 'null')
    if (Array.isArray(parsed)) return parsed
  } catch {}
  return []
}

export function savePins(id, pins) {
  try { localStorage.setItem(pinsKey(id), JSON.stringify(pins)) } catch {}
}

export function loadCachedQuestions(id) {
  try {
    const parsed = JSON.parse(localStorage.getItem(questionsKey(id)) || 'null')
    if (Array.isArray(parsed) && parsed.length) return parsed
  } catch {}
  return null
}

export function cacheQuestions(id, questions) {
  try { localStorage.setItem(questionsKey(id), JSON.stringify(questions)) } catch {}
}

// The full question objects the candidate pinned, in band order — so the Prep
// Package can render them as cue cards. Pins store question text only.
export function pinnedCueCards(id) {
  const pins = loadPins(id)
  if (!pins.length) return []
  const all = loadCachedQuestions(id) || []
  const byText = new Map(all.map(q => [q.question, q]))
  return pins
    .map(text => byText.get(text) || { question: text, category: 'Strengths' })
    .sort(sortByCategory)
}
