// Interview Tracker (Rolodex) — fullscreen overlay, kept as the shipped app: a
// stack of cards with faux backs, the active one flips on browse; photo left,
// details right; prev/next navigation.
function Rolodex({ onClose }) {
  const { Icon } = window.CareerCoach20_a155a5
  const items = window.CC_SEED.interviews
  const [i, setI] = React.useState(0)
  const [flipKey, setFlipKey] = React.useState(0)
  const total = items.length
  const cur = items[i]
  const go = d => { setI(x => (x + d + total) % total); setFlipKey(k => k + 1) }

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const navBtn = { flexShrink: 0, width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-card)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }
  const Logo = ({ size = 44 }) => <span style={{ width: size, height: size, borderRadius: 10, flexShrink: 0, background: cur.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: size * 0.38 }}>{cur.logo}</span>

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, backdropFilter: 'blur(3px)', background: 'rgba(10,7,4,0.94)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px', borderBottom: '1px solid rgba(122,83,28,0.4)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="user" size={20} color="#818cf8" />
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: '#f0e4d0' }}>Interview Tracker</h2>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: '#7a6050' }}>{i + 1} / {total}</span>
        </div>
        <button onClick={onClose} aria-label="Close" style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid rgba(122,83,28,0.5)', background: 'rgba(45,31,22,0.6)', color: '#c09a70', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={18} /></button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', maxWidth: 760 }}>
          <button onClick={() => go(-1)} style={navBtn}><Icon name="chevron-right" size={20} style={{ transform: 'rotate(180deg)' }} /></button>

          <div style={{ flex: 1, minWidth: 0, position: 'relative', perspective: '1500px', minHeight: 252 }}>
            <div style={{ position: 'absolute', left: 12, right: 12, top: 12, bottom: 0, borderRadius: 16, background: '#2d1f16', border: '1px solid rgba(61,43,31,0.4)', transform: 'translateY(12px) scale(.95)', opacity: 0.45 }} />
            <div style={{ position: 'absolute', left: 6, right: 6, top: 6, bottom: 0, borderRadius: 16, background: '#2d1f16', border: '1px solid rgba(61,43,31,0.5)', transform: 'translateY(6px) scale(.975)', opacity: 0.7 }} />

            <div key={flipKey} style={{ position: 'relative', display: 'flex', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(61,43,31,0.6)', background: '#2d1f16', boxShadow: 'var(--shadow-raised)', minHeight: 240, animation: 'cc-rolodexFlip 0.4s ease', transformOrigin: 'top center', backfaceVisibility: 'hidden' }}>
              <div style={{ width: '40%', flexShrink: 0, background: '#1c1410', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="user" size={48} color="#5a4636" />
              </div>
              <div style={{ flex: 1, minWidth: 0, padding: 18, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Logo />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 600, color: '#f0e4d0', lineHeight: 1.2 }}>{cur.company}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: '#c09a70' }}>{cur.jobTitle}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16, fontFamily: 'var(--font-body)', fontSize: 12, color: '#c09a70', marginTop: 14 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="calendar" size={14} /> {cur.date}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="user" size={14} /> {cur.duration}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: '#7a6050', marginTop: 6 }}>{cur.candidateName}</div>
                {cur.client && <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12, color: '#c09a70', marginTop: 8 }}><Icon name="briefcase" size={14} color="#34d399" /> Client: {cur.client}</div>}
                {cur.panel?.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12, color: '#c09a70', marginTop: 6 }}>
                    <Icon name="users" size={14} color="#818cf8" style={{ marginTop: 2, flexShrink: 0 }} />
                    <span>{cur.panel.map((p, k) => `${p.name}${p.role ? ` (${p.role})` : ''}`).join(' · ')}</span>
                  </div>
                )}
                <div style={{ flex: 1 }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                  <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 12, color: '#818cf8' }}><Icon name="file-text" size={14} /> View transcript</button>
                  <button style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#7a6050' }}><Icon name="trash" size={16} /></button>
                </div>
              </div>
            </div>
          </div>

          <button onClick={() => go(1)} style={navBtn}><Icon name="chevron-right" size={20} /></button>
        </div>
      </div>
    </div>
  )
}
window.Rolodex = Rolodex
