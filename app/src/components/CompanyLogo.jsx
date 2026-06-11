import { useState, useMemo, useEffect } from 'react'

// Real logo via Clearbit (full name + first word), then Google favicons, then a
// gradient initials tile. Mirrors the InterviewRolodex logo resolution.
function logoCandidates(company) {
  const words = (company || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const domains = [...new Set([words.join(''), words[0]])].map(d => `${d}.com`)
  return [
    ...domains.map(d => `https://logo.clearbit.com/${d}`),
    ...domains.map(d => `https://www.google.com/s2/favicons?domain=${d}&sz=128`),
  ]
}
const initials = n => (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

export default function CompanyLogo({ company, size = 28, radius = 8 }) {
  const cands = useMemo(() => logoCandidates(company), [company])
  const [idx, setIdx] = useState(0)
  useEffect(() => setIdx(0), [company])
  const url = cands[idx]
  return (
    <div
      className="overflow-hidden flex items-center justify-center shrink-0 text-white font-bold"
      style={{ width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.38), background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}
    >
      {url
        ? <img src={url} alt="" className="w-full h-full object-contain bg-white" onError={() => setIdx(i => i + 1)} />
        : <span>{initials(company)}</span>}
    </div>
  )
}
