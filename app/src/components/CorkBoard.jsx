import { useState, useEffect, useMemo } from 'react'
import { X, Linkedin } from 'lucide-react'
import { useLang, getLang } from '../i18n.jsx'
import { loadLanded, syncLanded, loadWall, CHRONICLE_ISSUES, HALL_OF_FAME_SEED } from '../lib/landed.js'

// The Landing Zone — a cafeteria/campus cork board where every landed job is
// pinned as a textured, 3D post-it announcement. Tabs: This board (latest
// issue + real reports) · Hall of Fame (big-brand landings) · The Archives
// (older boards, aged). Textures are inline fractal-noise SVGs — no assets.
const CORK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.55 0 0 0 0 0.38 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")"
const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.05'/%3E%3C/svg%3E\")"

// A glossy 3D push pin.
export function PushPin({ color = '#c0271d', size = 26 }) {
  const gid = 'pin-' + color.replace('#', '')
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} aria-hidden="true" style={{ position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)', zIndex: 3, filter: 'drop-shadow(0 3px 2.5px rgba(0,0,0,0.4))' }}>
      <defs>
        <radialGradient id={gid} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.25" stopColor={color} />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <line x1="15" y1="17" x2="15" y2="26" stroke="#9a9a9a" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="15" cy="11" r="8.5" fill={`url(#${gid})`} />
      <ellipse cx="12" cy="8" rx="3" ry="2" fill="#fff" opacity="0.55" />
    </svg>
  )
}

const PIN_COLORS = ['#c0271d', '#1d4ed8', '#0f8a43', '#b58a00', '#7c3aed']
const NOTE_TINTS = ['#fefce8', '#fdfaf0', '#f0fdf4', '#eff6ff', '#fdf4ff', '#fff7ed']
const ROTS = [-2.4, 1.8, -1.1, 2.6, -1.8, 0.9, 2.1, -2.9]

const fmtLanded = iso => {
  try { return new Date(iso).toLocaleDateString(getLang() === 'pt' ? 'pt-BR' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' }) } catch { return '' }
}

// One pinned announcement post-it (hover: straighten + lift).
function StoryNote({ s, i, aged, t }) {
  const rot = ROTS[i % ROTS.length]
  return (
    <div
      className="relative"
      style={{ transform: `rotate(${rot}deg)`, transition: 'transform 0.18s var(--ease-out)', filter: aged ? 'sepia(0.35) contrast(0.94) brightness(0.96)' : undefined }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'rotate(0deg) scale(1.04)'; e.currentTarget.style.zIndex = 5 }}
      onMouseLeave={e => { e.currentTarget.style.transform = `rotate(${rot}deg)`; e.currentTarget.style.zIndex = 1 }}
    >
      <PushPin color={PIN_COLORS[i % PIN_COLORS.length]} />
      <div className="relative" style={{ background: NOTE_TINTS[i % NOTE_TINTS.length], backgroundImage: GRAIN, borderRadius: 2, padding: '20px 16px 14px', boxShadow: '0 8px 18px rgba(0,0,0,0.38), 0 2px 5px rgba(0,0,0,0.22), inset 0 -14px 20px -16px rgba(0,0,0,0.28)' }}>
        {/* curled corner */}
        <span aria-hidden="true" style={{ position: 'absolute', right: 0, bottom: 0, width: 0, height: 0, borderStyle: 'solid', borderWidth: '0 0 22px 22px', borderColor: 'transparent transparent rgba(0,0,0,0.13) transparent', filter: 'drop-shadow(-2px -2px 2px rgba(0,0,0,0.12))' }} />
        <div className="flex justify-between" style={{ fontFamily: 'var(--font-body)', fontSize: 9.5, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8c7556', borderBottom: '1px solid rgba(0,0,0,0.1)', paddingBottom: 5, marginBottom: 9 }}>
          <span>{t('landed & reported')}</span><span>{s.landed}</span>
        </div>
        <div className="flex items-center" style={{ gap: 10, marginBottom: 8 }}>
          <span className="flex items-center justify-center" style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, background: s.avatarBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }}>{s.initials}</span>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 700, color: '#2c1f14', lineHeight: 1.25 }}>{s.name} {s.hof && <span title={t('Hall of Fame')}>⭐</span>}</div>
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: '#2c1f14', lineHeight: 1.08 }}>{s.jobTitle}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: '#5c3d20', margin: '2px 0 8px' }}>@ {s.company}</div>
        {s.quote && <p style={{ margin: '0 0 10px', fontFamily: 'var(--font-body)', fontSize: 11.5, fontStyle: 'italic', lineHeight: 1.5, color: '#6b5a42' }}>{s.quote}</p>}
        {s.linkedin && (
          <a href={s.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center" style={{ gap: 5, fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 700, color: '#1d4ed8', textDecoration: 'none' }}>
            <Linkedin style={{ width: 13, height: 13 }} /> {t('Connect')}
          </a>
        )}
      </div>
    </div>
  )
}

export default function CorkBoard({ onClose }) {
  const { t } = useLang()
  const [tab, setTab] = useState('board') // board | fame | archives
  const [reports, setReports] = useState(() => loadLanded())
  const [wall, setWall] = useState([])

  useEffect(() => { syncLanded().then(setReports).catch(() => {}) }, [])
  // The public wall — everyone's landings, newest first (anon-readable).
  useEffect(() => { loadWall().then(setWall).catch(() => {}) }, [])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // This board = the public wall (canonical) + your local reports that haven't
  // landed on the wall yet (offline / just-filed) + the seed stories.
  const boardStories = useMemo(() => {
    const key = r => [r.name, r.jobTitle, r.company].join('|').toLowerCase()
    const seen = new Set()
    const out = []
    for (const r of [...wall, ...reports]) {
      const k = key(r)
      if (seen.has(k)) continue
      seen.add(k)
      out.push({ ...r, landed: fmtLanded(r.landedAt) })
    }
    return [...out, ...(CHRONICLE_ISSUES[0]?.stories || [])]
  }, [wall, reports])

  const fame = useMemo(() => {
    const key = r => [r.name, r.company].join('|').toLowerCase()
    const seen = new Set()
    const out = []
    for (const r of [...wall, ...reports]) {
      if (!r.hof || seen.has(key(r))) continue
      seen.add(key(r))
      out.push({ name: r.name, company: r.company, date: fmtLanded(r.landedAt), avatarBg: r.avatarBg, initials: r.initials })
    }
    return [...out, ...HALL_OF_FAME_SEED]
  }, [wall, reports])

  const tabs = [
    { id: 'board', label: t('This board') },
    { id: 'fame', label: t('Hall of Fame') },
    { id: 'archives', label: t('The Archives') },
  ]

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{ background: 'rgba(10,7,4,0.9)', backdropFilter: 'blur(3px)', padding: '22px 18px' }} onClick={onClose}>
      {/* Wooden frame */}
      <div onClick={e => e.stopPropagation()} className="relative w-full h-full" style={{ maxWidth: 920, maxHeight: 860, borderRadius: 6, padding: 16, background: 'linear-gradient(135deg, #7a5230 0%, #93683f 30%, #6b4527 65%, #8a5f38 100%)', boxShadow: '0 24px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.2)' }}>
        {/* Cork surface */}
        <div className="relative w-full h-full overflow-hidden flex flex-col" style={{ borderRadius: 3, background: '#b98d5e', backgroundImage: CORK, boxShadow: 'inset 0 2px 14px rgba(0,0,0,0.45), inset 0 0 60px rgba(60,35,10,0.25)' }}>

          <button onClick={onClose} aria-label={t('Close the board')} className="absolute flex items-center justify-center hover:opacity-90" style={{ top: 12, right: 12, zIndex: 6, width: 34, height: 34, borderRadius: '50%', border: '1px solid #8a6a45', background: 'rgba(70,45,20,0.55)', color: '#f2e3c8', cursor: 'pointer' }}>
            <X style={{ width: 17, height: 17 }} />
          </button>

          {/* Pinned header card */}
          <div className="shrink-0 flex justify-center" style={{ paddingTop: 24, paddingBottom: 2 }}>
            <div className="relative" style={{ background: '#fdfaf0', backgroundImage: GRAIN, padding: '14px 34px 12px', transform: 'rotate(-0.8deg)', boxShadow: '0 6px 14px rgba(0,0,0,0.35), 0 1px 3px rgba(0,0,0,0.2)', borderRadius: 2 }}>
              <PushPin color="#b58a00" />
              <h1 className="text-center" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#2c1f14', lineHeight: 1.05 }}>{t('The Landing Zone')}</h1>
              <p className="text-center" style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: 16, color: '#8c7556' }}>{t('they landed the job — pin yours next ✎')}</p>
            </div>
          </div>

          {/* Pinned paper tabs */}
          <div className="shrink-0 flex justify-center flex-wrap" style={{ gap: 14, padding: '16px 16px 4px' }}>
            {tabs.map((tb, i) => {
              const active = tab === tb.id
              return (
                <button key={tb.id} onClick={() => setTab(tb.id)} className="relative" style={{ padding: '7px 16px 6px', border: 'none', cursor: 'pointer', background: active ? '#fdfaf0' : '#efe4c8', backgroundImage: GRAIN, borderRadius: 2, transform: active ? 'rotate(0deg)' : `rotate(${i % 2 ? 1.4 : -1.4}deg)`, boxShadow: active ? '0 6px 12px rgba(0,0,0,0.35)' : '0 3px 7px rgba(0,0,0,0.28)', fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: active ? '#2c1f14' : '#6b5a42', opacity: active ? 1 : 0.85, transition: 'transform 0.15s ease, box-shadow 0.15s ease' }}>
                  <PushPin color={active ? '#c0271d' : '#8a7a54'} size={18} />
                  {tb.label}
                </button>
              )
            })}
          </div>

          {/* Board content */}
          <div className="flex-1 overflow-y-auto" style={{ padding: '18px 28px 30px' }}>
            {tab === 'board' && (
              <div className="grid items-start" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '30px 24px' }}>
                {boardStories.map((s, i) => <StoryNote key={(s.id || s.name) + s.company} s={s} i={i} t={t} />)}
              </div>
            )}

            {tab === 'fame' && (
              // Gold walk-of-fame stars (data-driven — visual gets a later pass).
              <div className="grid items-start" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '26px 22px', paddingTop: 6 }}>
                {fame.map((f, i) => (
                  <div key={f.name + f.company} className="relative text-center" style={{ transform: `rotate(${ROTS[(i + 3) % ROTS.length] / 2}deg)` }}>
                    <div style={{ background: 'linear-gradient(160deg, #3d3d42 0%, #2b2b30 60%, #414147 100%)', border: '2px solid #d4af37', borderRadius: 4, padding: '18px 12px 14px', boxShadow: '0 8px 18px rgba(0,0,0,0.4), inset 0 0 22px rgba(212,175,55,0.12)' }}>
                      <div style={{ fontSize: 40, lineHeight: 1, color: '#d4af37', textShadow: '0 0 14px rgba(212,175,55,0.6)' }}>★</div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700, color: '#f4e6bf', marginTop: 6, lineHeight: 1.1 }}>{f.name}</div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#d4af37', marginTop: 4 }}>{f.company}</div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 10.5, color: '#b7a15e', marginTop: 2 }}>{[f.industry, f.date].filter(Boolean).join(' · ')}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'archives' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
                {CHRONICLE_ISSUES.slice(1).map(issue => (
                  <div key={issue.id}>
                    <div className="flex items-center justify-center" style={{ gap: 10, marginBottom: 16 }}>
                      <span style={{ flex: 1, height: 1, background: 'rgba(60,35,10,0.35)' }} />
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.14em', color: '#5c4526', background: '#d9c49a', padding: '4px 12px', borderRadius: 999, boxShadow: '0 2px 5px rgba(0,0,0,0.25)' }}>
                        {issue.vol} · {issue.no} · {issue.date}
                      </span>
                      <span style={{ flex: 1, height: 1, background: 'rgba(60,35,10,0.35)' }} />
                    </div>
                    <div className="grid items-start" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '30px 24px' }}>
                      {issue.stories.map((s, i) => <StoryNote key={s.name + s.company} s={s} i={i} aged t={t} />)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
