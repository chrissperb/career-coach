import { useState, useMemo, useEffect } from 'react'

// Map big-company divisions / brands to the parent domain so e.g. "Microsoft
// Industry Solutions Delivery" or "Amazon Web Services" shows the Microsoft /
// Amazon logo — a more recognizable, inspiring mark.
const PARENT_BRANDS = {
  microsoft: 'microsoft.com',
  amazon: 'amazon.com', aws: 'amazon.com',
  google: 'google.com', alphabet: 'google.com',
  meta: 'meta.com', facebook: 'meta.com', instagram: 'meta.com',
  apple: 'apple.com', ibm: 'ibm.com', oracle: 'oracle.com', salesforce: 'salesforce.com',
  sap: 'sap.com', accenture: 'accenture.com', deloitte: 'deloitte.com', pwc: 'pwc.com',
  kpmg: 'kpmg.com', ey: 'ey.com', capgemini: 'capgemini.com', cognizant: 'cognizant.com',
  nvidia: 'nvidia.com', intel: 'intel.com', adobe: 'adobe.com', netflix: 'netflix.com',
  uber: 'uber.com', spotify: 'spotify.com', linkedin: 'linkedin.com', github: 'github.com',
  capitalone: 'capitalone.com',
}

// Corporate filler dropped before guessing a domain (so "Capital One Financial
// Corporation" still resolves to capitalone.com).
const STOP = new Set(['the', 'and', 'of', 'financial', 'corporation', 'corp', 'inc', 'incorporated',
  'llc', 'ltd', 'limited', 'group', 'holdings', 'holding', 'co', 'company', 'companies', 'bank',
  'banking', 'plc', 'sa', 'ag', 'nv', 'gmbh', 'technologies', 'technology', 'solutions', 'services',
  'consulting', 'global', 'international', 'industries', 'enterprises', 'systems'])

// Logo sources to try in order: a recognized parent brand, then the cleaned full
// name, the first two words joined (e.g. "Capital One" → capitalone), and the first
// word — each via Clearbit then Google favicons; initials tile is the final fallback.
function logoCandidates(company) {
  const raw = (company || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)
  if (!raw.length) return []

  const brandHit = raw.find(w => PARENT_BRANDS[w])
  const words = raw.filter(w => !STOP.has(w))
  const base = words.length ? words : raw
  const domains = [...new Set([
    ...(brandHit ? [PARENT_BRANDS[brandHit]] : []),
    `${base.join('')}.com`,
    ...(base.length >= 2 ? [`${base[0]}${base[1]}.com`] : []),
    `${base[0]}.com`,
  ])]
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

  // With a real logo, keep the tile transparent so colored/transparent brand
  // marks blend on any background (no white corners). Only the initials
  // fallback uses the gradient tile.
  return (
    <div
      className="overflow-hidden flex items-center justify-center shrink-0 text-white font-bold"
      style={{
        width: size, height: size, borderRadius: radius,
        fontSize: Math.round(size * 0.38),
        background: url ? 'transparent' : 'linear-gradient(135deg,#6366f1,#0ea5e9)',
      }}
    >
      {url
        ? <img
            src={url} alt="" className="w-full h-full object-contain"
            onError={() => setIdx(i => i + 1)}
            // Google/Clearbit return a generic ~16px globe placeholder (HTTP 200) for
            // unknown domains — reject it and fall through to the next source/initials.
            onLoad={e => { if ((e.currentTarget.naturalWidth || 99) <= 16) setIdx(i => i + 1) }}
          />
        : <span>{initials(company)}</span>}
    </div>
  )
}
