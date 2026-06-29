// Famous-founder caricatures for the "CEO in the room" easter egg in Live
// Interview. We surface the iconic founder rather than the current CEO on
// purpose — it's more fun, and the signature traits (Jobs' turtleneck + round
// glasses, Gates' big specs, Dorsey's beard) carry the recognition. Flat,
// friendly SVG so it reads at small sizes.

// Company → founder. First match wins; null means "no celebrity in the room".
export function founderFor(company) {
  const c = (company || '').toLowerCase()
  if (/microsoft/.test(c)) return { key: 'gates', name: 'Bill Gates', ring: '#7da6e0' }
  if (/\bapple\b/.test(c)) return { key: 'jobs', name: 'Steve Jobs', ring: '#b8b8bd' }
  if (/\bmeta\b|facebook|instagram|whatsapp|oculus/.test(c)) return { key: 'zuck', name: 'Mark Zuckerberg', ring: '#5b8def' }
  if (/twitter|tesla|spacex|boring company|neuralink|\bxai\b|x corp/.test(c)) return { key: 'musk', name: 'Elon Musk', ring: '#9aa0a6' }
  if (/square|\bblock\b|cash ?app|afterpay|tidal/.test(c)) return { key: 'dorsey', name: 'Jack Dorsey', ring: '#7bdcb5' }
  return null
}

const SKIN = '#f1c9a4'

function Gates() {
  return (
    <g>
      <path d="M14 64 Q32 50 50 64 L50 64 Z" fill="#8a9a5b" />
      <rect x="14" y="56" width="36" height="10" fill="#8a9a5b" />
      <ellipse cx="32" cy="34" rx="15" ry="16" fill={SKIN} />
      {/* side-parted brown hair */}
      <path d="M17 30 Q19 16 33 16 Q47 16 47 31 Q44 22 33 22 Q24 22 22 30 Z" fill="#7b5a3a" />
      {/* big clear glasses */}
      <g fill="none" stroke="#4a3f33" strokeWidth="1.6">
        <rect x="20" y="31" width="11" height="9" rx="2.5" />
        <rect x="33" y="31" width="11" height="9" rx="2.5" />
        <line x1="31" y1="35" x2="33" y2="35" />
      </g>
      <path d="M28 44 Q32 47 36 44" stroke="#b07a5a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Jobs() {
  return (
    <g>
      {/* black turtleneck */}
      <path d="M12 64 Q32 50 52 64 Z" fill="#16161a" />
      <rect x="12" y="55" width="40" height="11" fill="#16161a" />
      <path d="M24 54 Q32 60 40 54 L40 50 L24 50 Z" fill="#222227" />
      <ellipse cx="32" cy="33" rx="14.5" ry="15.5" fill={SKIN} />
      {/* gray receding hair + stubble */}
      <path d="M18 30 Q20 18 32 18 Q44 18 46 30 Q40 24 32 24 Q24 24 18 30 Z" fill="#9b9b9b" />
      <path d="M20 38 Q32 50 44 38 Q44 45 32 47 Q20 45 20 38 Z" fill="#bcae9e" opacity="0.5" />
      {/* round rimless glasses */}
      <g fill="none" stroke="#6f6f72" strokeWidth="1.5">
        <circle cx="26" cy="35" r="5.2" />
        <circle cx="39" cy="35" r="5.2" />
        <line x1="31.2" y1="35" x2="33.8" y2="35" />
      </g>
      <path d="M28 45 Q32 47 36 45" stroke="#b07a5a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Zuck() {
  return (
    <g>
      {/* gray crewneck */}
      <path d="M12 64 Q32 51 52 64 Z" fill="#b9bfc7" />
      <rect x="12" y="56" width="40" height="10" fill="#b9bfc7" />
      <path d="M26 55 Q32 60 38 55 L38 51 L26 51 Z" fill="#a7adb6" />
      <ellipse cx="32" cy="34" rx="14.5" ry="15" fill="#f4cdab" />
      {/* short curly brown hair, straight fringe */}
      <path d="M18 31 Q17 18 32 17 Q47 18 46 31 Q45 25 41 24 Q44 27 40 27 Q42 24 36 24 Q39 27 34 26 Q36 23 30 25 Q33 27 27 26 Q25 23 23 26 Q26 27 22 27 Q20 25 18 31 Z" fill="#6b4f34" />
      <path d="M27 41 Q32 44 37 41" stroke="#c08a64" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <circle cx="27" cy="35" r="1.5" fill="#3a2f25" /><circle cx="37" cy="35" r="1.5" fill="#3a2f25" />
    </g>
  )
}

function Musk() {
  return (
    <g>
      {/* dark blazer */}
      <path d="M12 64 Q32 50 52 64 Z" fill="#2a2f3a" />
      <rect x="12" y="55" width="40" height="11" fill="#2a2f3a" />
      <path d="M27 54 L32 62 L37 54 Z" fill="#e9ebf0" />
      <ellipse cx="32" cy="34" rx="14.5" ry="15.5" fill={SKIN} />
      {/* short dark hair, receding temples */}
      <path d="M19 30 Q21 19 32 19 Q43 19 45 30 Q41 25 32 25 Q23 25 19 30 Z" fill="#4a3a2c" />
      <circle cx="27" cy="35" r="1.5" fill="#3a2f25" /><circle cx="37" cy="35" r="1.5" fill="#3a2f25" />
      {/* slight smirk */}
      <path d="M28 44 Q33 47 37 43" stroke="#b07a5a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Dorsey() {
  return (
    <g>
      <path d="M12 64 Q32 52 52 64 Z" fill="#222" />
      <rect x="12" y="57" width="40" height="9" fill="#222" />
      {/* bald head */}
      <ellipse cx="32" cy="32" rx="14.5" ry="15" fill={SKIN} />
      <path d="M19 28 Q24 22 32 22 Q40 22 45 28 Q40 26 32 26 Q24 26 19 28 Z" fill="#5b4636" opacity="0.25" />
      {/* full beard */}
      <path d="M18 34 Q19 52 32 54 Q45 52 46 34 Q44 46 32 47 Q20 46 18 34 Z" fill="#5b4636" />
      <path d="M24 40 Q32 44 40 40 Q40 46 32 47 Q24 46 24 40 Z" fill="#6b5340" />
      <circle cx="27" cy="33" r="1.5" fill="#3a2f25" /><circle cx="37" cy="33" r="1.5" fill="#3a2f25" />
      {/* nose stud */}
      <circle cx="34.5" cy="38" r="0.9" fill="#e6c067" />
    </g>
  )
}

const FACES = { gates: Gates, jobs: Jobs, zuck: Zuck, dorsey: Dorsey, musk: Musk }

export default function FounderAvatar({ founder, size = 56 }) {
  const Face = FACES[founder?.key]
  if (!Face) return null
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={founder.name}>
      <defs>
        <clipPath id={`fa-${founder.key}`}><circle cx="32" cy="32" r="31" /></clipPath>
      </defs>
      <circle cx="32" cy="32" r="31" fill="#f5f1ea" />
      <g clipPath={`url(#fa-${founder.key})`}><Face /></g>
      <circle cx="32" cy="32" r="31" fill="none" stroke={founder.ring} strokeWidth="2" />
    </svg>
  )
}
