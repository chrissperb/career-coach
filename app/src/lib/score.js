// Overall match score for an analysis, as a 0–100 percentage.
// Mirrors the per-item dots (1–5): prefers the user's adjusted score
// (userMatchScore) and falls back to the model's matchScore. Centralized here so
// the summary gauge, recruiter banner, and the top picker all agree.

export function analysisItems(a) {
  if (!a) return []
  return [
    ...(a.responsibilities || []),
    ...(a.requiredQualifications || []),
    ...(a.preferredQualifications || []),
  ]
}

// Returns an integer 0–100, or null when there are no scored items.
export function overallScore(a) {
  const items = analysisItems(a)
  if (!items.length) return null
  const sum = items.reduce((acc, i) => acc + (i.userMatchScore ?? i.matchScore ?? 0), 0)
  return Math.round((sum / (items.length * 5)) * 100)
}

// Map a percentage to a band that matches ScoreBadge's 1–5 color language.
// hex pairs are for inline styling (header chips use inline styles, not classes).
export function scoreBand(pct) {
  if (pct == null) return { key: 'na', label: 'No score', fg: '#78716c', bg: 'rgba(120,113,108,0.15)' }
  if (pct >= 85) return { key: 'exceptional', label: 'Exceptional', fg: '#059669', bg: 'rgba(5,150,105,0.16)' }
  if (pct >= 70) return { key: 'strong', label: 'Strong', fg: '#0284c7', bg: 'rgba(2,132,199,0.16)' }
  if (pct >= 55) return { key: 'partial', label: 'Partial', fg: '#d97706', bg: 'rgba(217,119,6,0.18)' }
  if (pct >= 40) return { key: 'limited', label: 'Limited', fg: '#ea580c', bg: 'rgba(234,88,12,0.18)' }
  return { key: 'gap', label: 'Gap', fg: '#dc2626', bg: 'rgba(220,38,38,0.16)' }
}
