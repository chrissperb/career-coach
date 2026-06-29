// "Are you ready for this?" — the questions the candidate should be ready to
// ANSWER (the mirror of the cue cards, which are what they ASK). Shared so the
// Hot Seat stage and the Prep Package render the same deck. Pins store question
// text only — same contract as cueCards.js.

export const hsQuestionsKey = id => `hotseat_questions_${id}`
export const hsPinsKey = id => `hotseat_pins_${id}`

// Question type → ordering and accent. The accent is the only color the card
// carries (a slim top tab), so the Hot Seat stays distinct from the cue cards'
// pastel post-it palette.
export const HS_TYPE_ORDER = ['About you', 'Behavioral', 'Role & skills', 'Motivation & fit', 'Curveball']
export const HS_TYPES = {
  'About you':        { accent: '#d97706' },
  'Behavioral':       { accent: '#0d9488' },
  'Role & skills':    { accent: '#4f46e5' },
  'Motivation & fit': { accent: '#db2777' },
  'Curveball':        { accent: '#7c3aed' },
}
export const HS_DEFAULT_ACCENT = '#6366f1'
export const hsAccent = q => HS_TYPES[q?.type]?.accent || HS_DEFAULT_ACCENT

export function hsSortByType(a, b) {
  const ia = HS_TYPE_ORDER.indexOf(a.type)
  const ib = HS_TYPE_ORDER.indexOf(b.type)
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
}

export function loadHsPins(id) {
  try {
    const parsed = JSON.parse(localStorage.getItem(hsPinsKey(id)) || 'null')
    if (Array.isArray(parsed)) return parsed
  } catch {}
  return []
}
export function saveHsPins(id, pins) {
  try { localStorage.setItem(hsPinsKey(id), JSON.stringify(pins)) } catch {}
}

export function loadHsQuestions(id) {
  try {
    const parsed = JSON.parse(localStorage.getItem(hsQuestionsKey(id)) || 'null')
    if (Array.isArray(parsed) && parsed.length) return parsed
  } catch {}
  return null
}
export function cacheHsQuestions(id, questions) {
  try { localStorage.setItem(hsQuestionsKey(id), JSON.stringify(questions)) } catch {}
}

// The full pinned question objects, in type order, for the Prep Package. Falls
// back to a bare object so a pin orphaned by a regenerate still renders.
export function pinnedHotSeat(id) {
  const pins = loadHsPins(id)
  if (!pins.length) return []
  const all = loadHsQuestions(id) || []
  const byText = new Map(all.map(q => [q.question, q]))
  return pins
    .map(text => byText.get(text) || { question: text, type: 'About you' })
    .sort(hsSortByType)
}
