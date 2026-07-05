// Option 2 — The Landing Zone: a cafeteria/campus cork board where every
// landed job is pinned as a high-fidelity, textured, 3D post-it announcement.
// Same data as the Chronicle; circle-the-ad energy traded for push-pin energy.
const CB_CORK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.55 0 0 0 0 0.38 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")"
const CB_GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.05'/%3E%3C/svg%3E\")"

// A glossy 3D push pin.
function PushPin({ color = '#c0271d' }) {
  return (
    <svg viewBox="0 0 30 30" width="26" height="26" aria-hidden="true" style={{ position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)', zIndex: 3, filter: 'drop-shadow(0 3px 2.5px rgba(0,0,0,0.4))' }}>
      <defs>
        <radialGradient id={'pin-' + color.replace('#', '')} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.25" stopColor={color} />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <line x1="15" y1="17" x2="15" y2="26" stroke="#9a9a9a" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="15" cy="11" r="8.5" fill={'url(#pin-' + color.replace('#', '') + ')'} />
      <ellipse cx="12" cy="8" rx="3" ry="2" fill="#fff" opacity="0.55" />
    </svg>
  )
}

function CorkBoard({ onClose }) {
  const { Icon } = window.CareerCoach20_a155a5
  const stories = window.CC_SEED.chronicle.issues.flatMap(iss => iss.stories)
  const pinColors = ['#c0271d', '#1d4ed8', '#0f8a43', '#b58a00', '#7c3aed']
  const noteTints = ['#fefce8', '#fdfaf0', '#f0fdf4', '#eff6ff', '#fdf4ff', '#fff7ed']

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const rot = i => [(-2.4), 1.8, (-1.1), 2.6, (-1.8), 0.9, 2.1, (-2.9)][i % 8]

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(10,7,4,0.9)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '22px 18px' }} onClick={onClose}>
      {/* Wooden frame */}
      <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: 'min(920px, 100%)', height: '100%', maxHeight: 860, borderRadius: 6, padding: 16, background: 'linear-gradient(135deg, #7a5230 0%, #93683f 30%, #6b4527 65%, #8a5f38 100%)', boxShadow: '0 24px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.2)' }}>
        {/* Cork surface */}
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', borderRadius: 3, background: '#b98d5e', backgroundImage: CB_CORK, boxShadow: 'inset 0 2px 14px rgba(0,0,0,0.45), inset 0 0 60px rgba(60,35,10,0.25)', display: 'flex', flexDirection: 'column' }}>

          <button onClick={onClose} aria-label="Close the board" style={{ position: 'absolute', top: 12, right: 12, zIndex: 6, width: 34, height: 34, borderRadius: '50%', border: '1px solid #8a6a45', background: 'rgba(70,45,20,0.55)', color: '#f2e3c8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>

          {/* Pinned header card */}
          <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'center', paddingTop: 24, paddingBottom: 6 }}>
            <div style={{ position: 'relative', background: '#fdfaf0', backgroundImage: CB_GRAIN, padding: '14px 34px 12px', transform: 'rotate(-0.8deg)', boxShadow: '0 6px 14px rgba(0,0,0,0.35), 0 1px 3px rgba(0,0,0,0.2)', borderRadius: 2 }}>
              <PushPin color="#b58a00" />
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#2c1f14', lineHeight: 1.05, textAlign: 'center' }}>The Landing Zone</h1>
              <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: 16, color: '#8c7556', textAlign: 'center' }}>they landed the job — pin yours next ✎</p>
            </div>
          </div>

          {/* The pinned announcements */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '18px 28px 30px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '30px 24px', alignItems: 'start' }}>
              {stories.map((s, i) => (
                <div key={s.name + s.company} style={{ position: 'relative', transform: `rotate(${rot(i)}deg)`, transition: 'transform 0.18s var(--ease-out)' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'rotate(0deg) scale(1.04)'; e.currentTarget.style.zIndex = 5 }}
                  onMouseLeave={e => { e.currentTarget.style.transform = `rotate(${rot(i)}deg)`; e.currentTarget.style.zIndex = 1 }}>
                  <PushPin color={pinColors[i % pinColors.length]} />
                  <div style={{ background: noteTints[i % noteTints.length], backgroundImage: CB_GRAIN, borderRadius: 2, padding: '20px 16px 14px', boxShadow: '0 8px 18px rgba(0,0,0,0.38), 0 2px 5px rgba(0,0,0,0.22), inset 0 -14px 20px -16px rgba(0,0,0,0.28)' }}>
                    {/* curled corner */}
                    <span aria-hidden="true" style={{ position: 'absolute', right: 0, bottom: 0, width: 0, height: 0, borderStyle: 'solid', borderWidth: '0 0 22px 22px', borderColor: 'transparent transparent rgba(0,0,0,0.13) transparent', filter: 'drop-shadow(-2px -2px 2px rgba(0,0,0,0.12))' }} />
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 9.5, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8c7556', borderBottom: '1px solid rgba(0,0,0,0.1)', paddingBottom: 5, marginBottom: 9, display: 'flex', justifyContent: 'space-between' }}>
                      <span>landed & reported</span><span>{s.landed}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, background: s.avatarBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, border: '2px solid #fff', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }}>{s.initials}</span>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 700, color: '#2c1f14', lineHeight: 1.25 }}>{s.name} {s.hof && <span title="Hall of Fame">⭐</span>}</div>
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: '#2c1f14', lineHeight: 1.08 }}>{s.jobTitle}</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: '#5c3d20', margin: '2px 0 8px' }}>@ {s.company}</div>
                    {s.quote && <p style={{ margin: '0 0 10px', fontFamily: 'var(--font-body)', fontSize: 11.5, fontStyle: 'italic', lineHeight: 1.5, color: '#6b5a42' }}>{s.quote}</p>}
                    <a href={s.linkedin} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-body)', fontSize: 11.5, fontWeight: 700, color: '#1d4ed8', textDecoration: 'none' }}><Icon name="linkedin" size={13} /> Connect</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
window.CorkBoard = CorkBoard
