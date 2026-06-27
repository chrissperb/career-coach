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

// Band → ordering, short label, and post-it colors (Job Match palette).
export const QUESTION_CATEGORY_ORDER = ['Strengths', 'Growth', 'Gaps']
export const QUESTION_LABELS = { Strengths: 'Strength', Growth: 'Growth', Gaps: 'Gap' }
export const QUESTION_THEMES = {
  Strengths: { bg: '#f0fdf4', strip: '#22c55e', inkMed: '#166534', inkLight: '#14532d', divider: '#bbf7d0' },
  Growth:    { bg: '#eff6ff', strip: '#3b82f6', inkMed: '#1e40af', inkLight: '#1e3a8a', divider: '#bfdbfe' },
  Gaps:      { bg: '#fffbeb', strip: '#f59e0b', inkMed: '#92400e', inkLight: '#78350f', divider: '#fde68a' },
}
export const DEFAULT_QUESTION_THEME = QUESTION_THEMES.Strengths

export const themeFor = q => QUESTION_THEMES[q?.category] || DEFAULT_QUESTION_THEME

export function sortByCategory(a, b) {
  const ia = QUESTION_CATEGORY_ORDER.indexOf(a.category)
  const ib = QUESTION_CATEGORY_ORDER.indexOf(b.category)
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
}

// "Strength · Success & Impact" — band first (color-matched), then the theme.
// `t` is the i18n translator; both halves translate, the topic is optional.
export function cueEyebrow(q, t = (x => x)) {
  const band = t(QUESTION_LABELS[q.category] || q.category || '')
  const topic = q.topic ? t(q.topic) : ''
  return topic ? `${band} · ${topic}` : band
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
