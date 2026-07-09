// Recruiter Add — the same capture experience as the candidate's "New analysis"
// modal, triggered from two places. mode 'opening' captures a JD (Upload PDF /
// From URL); mode 'candidate' captures a résumé. Optionally match against the
// counterpart right away — running it has the same effect as a candidate
// analysis, but delivers the recruiter to the Bullseye instead of a match board.
function RecruiterAdd({ mode, onClose, onDone }) {
  const { Icon, Button, Badge } = window.CareerCoach20_a155a5
  const isOpening = mode === 'opening'
  const [view, setView] = React.useState('form') // form | running
  const [src, setSrc] = React.useState(null)      // captured JD or résumé
  const [urlMode, setUrlMode] = React.useState(false)
  const [url, setUrl] = React.useState('')
  const [matchIds, setMatchIds] = React.useState([]) // counterpart ids to match now

  const counterpart = isOpening ? window.CC_SEED.pool : window.CC_SEED.pipeline
  const cLabel = isOpening ? 'candidates from your pool' : 'openings in your pipeline'

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && view === 'form') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, view])

  const title = isOpening ? 'New job opening' : 'New candidate'
  const srcLabel = isOpening ? 'Job description' : 'Résumé'
  const toggle = id => setMatchIds(m => m.includes(id) ? m.filter(x => x !== id) : [...m, id])

  const SourceChip = ({ label, onClear }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
      <span style={{ width: 34, height: 34, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-card)', color: 'var(--accent)', flexShrink: 0 }}><Icon name={src.kind === 'url' ? 'globe' : 'file-text'} size={17} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-tint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-body)', fontSize: 11.5, color: '#16a34a' }}><Icon name="check" size={12} /> Captured</div>
      </div>
      <button onClick={onClear} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}><Icon name="x" size={15} /></button>
    </div>
  )
  const OptBtn = ({ icon, children, onClick }) => (
    <button onClick={onClick} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '11px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
      <Icon name={icon} size={16} /> {children}
    </button>
  )

  if (view === 'running') {
    return <window.RunningStory onComplete={() => onDone(matchIds.length > 0)} />
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 74, background: 'rgba(10,7,4,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(600px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Icon name={isOpening ? 'briefcase' : 'user'} size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', lineHeight: 1 }}>{title}</h2>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>
        </div>

        <div style={{ padding: '22px 24px 26px' }}>
          {/* Capture the JD or résumé — identical to the candidate flow */}
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 10px' }}>{srcLabel}</p>
          {src ? <SourceChip label={src.label} onClear={() => { setSrc(null); setUrlMode(false); setUrl('') }} />
            : urlMode ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                  <Icon name="globe" size={16} color="var(--text-muted)" />
                  <input autoFocus value={url} onChange={e => setUrl(e.target.value)} placeholder={isOpening ? 'https://careers.example.com/role' : 'https://linkedin.com/in/candidate'} style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)' }} />
                </div>
                <Button size="sm" onClick={() => url.trim() && setSrc({ kind: 'url', label: url.trim() })}>Fetch</Button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <OptBtn icon="download" onClick={() => setSrc({ kind: 'pdf', label: isOpening ? 'role-jd.pdf' : 'candidate-resume.pdf' })}>Upload PDF</OptBtn>
                <OptBtn icon="globe" onClick={() => setUrlMode(true)}>From URL</OptBtn>
              </div>
            )}

          {/* Optional immediate match against the counterpart */}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '22px 0 10px' }}>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Match now against…</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text-muted)' }}>optional · {cLabel}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
            {counterpart.map(item => {
              const on = matchIds.includes(item.id)
              const label = isOpening ? item.name : item.jobTitle
              const sub = isOpening ? item.title : item.client
              const logoBg = isOpening ? item.avatarBg : item.clientBg
              const glyph = isOpening ? item.name.split(' ').map(p => p[0]).join('') : item.clientLogo
              return (
                <button key={item.id} onClick={() => toggle(item.id)} style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid ' + (on ? 'var(--accent)' : 'var(--border-card)'), background: on ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                  <span style={{ width: 32, height: 32, borderRadius: isOpening ? '50%' : 8, flexShrink: 0, background: logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700 }}>{glyph}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
                    <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{sub}</span>
                  </span>
                  <span style={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0, border: '2px solid ' + (on ? 'var(--accent)' : 'var(--border-input)'), background: on ? 'var(--accent)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={12} color="var(--accent-contrast)" />}</span>
                </button>
              )
            })}
          </div>

          <Button onClick={() => setView('running')} disabled={!src} leftIcon={<Icon name="sparkles" size={16} />} style={{ width: '100%', marginTop: 22 }}>
            {matchIds.length > 0 ? `Add & match ${matchIds.length} → Bullseye` : `Add ${isOpening ? 'opening' : 'candidate'}`}
          </Button>
          {!src && <p style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', margin: '10px 0 0' }}>capture a {srcLabel.toLowerCase()} to begin</p>}
        </div>
      </div>
    </div>
  )
}
window.RecruiterAdd = RecruiterAdd
