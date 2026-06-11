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
}

// Logo sources to try in order: a recognized parent brand first, then the full
// company name and its first word (Clearbit), then Google favicons, then initials.
function logoCandidates(company) {
  const words = (company || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean)
  if (!words.length) return []

  const brandHit = words.find(w => PARENT_BRANDS[w])
  const domains = [...new Set([
    ...(brandHit ? [PARENT_BRANDS[brandHit]] : []),
    `${words.join('')}.com`,
    `${words[0]}.com`,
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
        ? <img src={url} alt="" className="w-full h-full object-contain" onError={() => setIdx(i => i + 1)} />
        : <span>{initials(company)}</span>}
    </div>
  )
}
