// Classifieds / Classificados — the newspaper reborn as job discovery. Jobs
// matched to the candidate's résumé are laid out as newsprint ads; circle the
// ones you like with a red marker (like a physical paper), then run one or all
// through analysis → lands on the results (job match). Same masthead energy as
// the original Career Chronicle.
const CL_PAPER = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.42 0 0 0 0 0.33 0 0 0 0 0.16 0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\"), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6'%3E%3Crect width='6' height='6' fill='none'/%3E%3Ccircle cx='1' cy='1' r='0.5' fill='%232a2113' opacity='0.05'/%3E%3C/svg%3E\")"

// Hand-drawn red marker ellipse around a circled ad, drawn on with a "woosh".
function ClRedCircle() {
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="none" style={{ position: 'absolute', inset: -6, width: 'calc(100% + 12px)', height: 'calc(100% + 12px)', pointerEvents: 'none' }} aria-hidden="true">
      <ellipse cx="100" cy="60" rx="93" ry="52" fill="none" stroke="#c0271d" strokeWidth="3" strokeLinecap="round" opacity="0.85" transform="rotate(-1.5 100 60)"
        strokeDasharray="470" strokeDashoffset="470" style={{ animation: 'cl-woosh 0.5s var(--ease-out) forwards' }} />
    </svg>
  )
}

function Classifieds({ onClose, onRun }) {
  const { Icon } = window.CareerCoach20_a155a5
  const C = window.CC_SEED.classifieds
  const [circled, setCircled] = React.useState([])
  const serif = 'Georgia, "Times New Roman", serif'
  const ink = '#2a2113', faded = '#6b5c38', rule = '#c9ba92'

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggle = id => setCircled(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id])
  const scoreColor = s => s >= 90 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'
  const n = circled.length

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(10,7,4,0.9)', backdropFilter: 'blur(3px)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '22px 18px 0' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ position: 'relative', width: 'min(940px, 100%)', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: '#f5efdd', backgroundImage: CL_PAPER, boxShadow: '0 24px 60px rgba(0,0,0,0.55)', borderRadius: '3px 3px 0 0', overflow: 'hidden' }}>
        <button onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 12, right: 12, zIndex: 5, width: 34, height: 34, borderRadius: '50%', border: '1px solid ' + rule, background: '#efe6cc', color: faded, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>

        {/* Masthead */}
        <div style={{ padding: '20px 34px 0', textAlign: 'center', flexShrink: 0 }}>
          <div style={{ fontFamily: serif, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.22em', color: faded, borderBottom: '1px solid ' + rule, paddingBottom: 6 }}>matched to your résumé · circle what fits</div>
          <h1 style={{ margin: '10px 0 8px', fontFamily: '"UnifrakturMaguntia", ' + serif, fontSize: 52, fontWeight: 400, color: ink, lineHeight: 1 }}>The Classifieds</h1>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px solid ' + ink, borderBottom: '1px solid ' + ink, padding: '5px 2px', fontFamily: serif, fontSize: 11.5, color: ink }}>
            <span>{C.edition}</span>
            <span style={{ fontWeight: 700 }}>SITUATIONS MATCHING YOUR SKILLS</span>
            <span>{C.listings.length} listings</span>
          </div>
          <p style={{ margin: '8px 0 2px', fontFamily: serif, fontSize: 12.5, fontStyle: 'italic', color: faded }}>
            Based on {C.basedOn} — {C.skills.join(' · ')}
          </p>
        </div>

        {/* Ads — newspaper columns */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 34px 24px' }}>
          <p style={{ margin: '0 0 12px', fontFamily: serif, fontSize: 12, color: faded, textAlign: 'center' }}>Tap a listing to circle it in red, like you would on the morning paper.</p>
          <div style={{ columnWidth: 260, columnGap: 28, columnRule: '1px solid ' + rule }}>
            {C.listings.map(job => {
              const on = circled.includes(job.id)
              return (
                <div key={job.id} onClick={() => toggle(job.id)} style={{ position: 'relative', breakInside: 'avoid', marginBottom: 18, padding: '12px 8px 14px', borderBottom: '1px solid ' + rule, cursor: 'pointer' }}>
                  {on && <ClRedCircle />}
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                    <h3 style={{ margin: 0, fontFamily: serif, fontSize: 17, fontWeight: 700, color: ink, lineHeight: 1.15 }}>{job.title}</h3>
                  </div>
                  <div style={{ fontFamily: serif, fontSize: 12.5, fontStyle: 'italic', color: faded, margin: '2px 0 6px' }}>{job.company} — {job.location}</div>
                  <p style={{ margin: '0 0 7px', fontFamily: serif, fontSize: 12.5, lineHeight: 1.5, color: '#3d3320' }}>{job.blurb}</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontFamily: serif, fontSize: 11.5, fontWeight: 700, color: ink }}>{job.salary}</span>
                    <span style={{ fontFamily: serif, fontSize: 10.5, color: faded }}>{job.tags.join(' · ')}</span>
                  </div>
                  {on && <span style={{ position: 'absolute', top: 6, left: 2, fontFamily: 'var(--font-display)', fontSize: 15, color: '#c0271d', transform: 'rotate(-8deg)' }}>✓ circled</span>}
                </div>
              )
            })}
          </div>
        </div>

        {/* Action tray */}
        <div style={{ flexShrink: 0, borderTop: '2px solid ' + ink, background: '#efe6cc', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontFamily: serif, fontSize: 15, fontWeight: 700, color: ink }}>{n === 0 ? 'Nothing circled yet' : `${n} listing${n > 1 ? 's' : ''} circled`}</div>
            <div style={{ fontFamily: serif, fontSize: 11.5, fontStyle: 'italic', color: faded }}>{n === 0 ? 'Circle the ones worth a shot.' : 'Run them through analysis to see your true match.'}</div>
          </div>
          <button onClick={() => onRun('all')} style={{ padding: '10px 16px', borderRadius: 'var(--radius-md)', border: '1px solid ' + rule, background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: ink, whiteSpace: 'nowrap' }}>Run all {C.listings.length}</button>
          <button onClick={() => n > 0 && onRun(circled)} disabled={n === 0} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 'var(--radius-md)', border: 'none', cursor: n === 0 ? 'not-allowed' : 'pointer', opacity: n === 0 ? 0.5 : 1, background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap' }}>
            <Icon name="sparkles" size={15} /> Analyze {n > 0 ? `${n} circled` : 'circled'}
          </button>
        </div>
      </div>
    </div>
  )
}
window.Classifieds = Classifieds
