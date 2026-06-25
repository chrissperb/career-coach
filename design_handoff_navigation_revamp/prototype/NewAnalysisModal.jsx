// New Analysis — a pop-up (no tab switch). No paste box, no name field: capture
// the JD (Upload PDF / From URL) and pick a résumé, then run. While it runs, a
// storytelling loading screen in the landing's theme.
function NewAnalysisModal({ onClose, onComplete }) {
  const { Icon, Button, Badge } = window.CareerCoach20_a155a5
  const [view, setView] = React.useState('form')
  const [jd, setJd] = React.useState(null)         // {kind, label}
  const [jdUrl, setJdUrl] = React.useState('')
  const [jdMode, setJdMode] = React.useState(null) // null | 'url'
  const [resume, setResume] = React.useState(null) // {kind, label}
  const saved = ['Fernando — Delivery PM', 'Fernando — AI Programs']

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && view === 'form') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, view])

  const ready = jd && resume
  function run() { setView('running') }

  // ── Captured-source chip (replaces the old textarea) ──
  const SourceChip = ({ icon, label, onClear }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
      <span style={{ width: 34, height: 34, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-card)', color: 'var(--accent)', flexShrink: 0 }}><Icon name={icon} size={17} /></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-tint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-body)', fontSize: 11.5, color: '#16a34a' }}><Icon name="check" size={12} /> Captured</div>
      </div>
      <button onClick={onClear} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}><Icon name="x" size={15} /></button>
    </div>
  )
  const OptBtn = ({ icon, children, onClick, tint }) => (
    <button onClick={onClick} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '11px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-card)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: tint || 'var(--text-primary)' }}>
      <Icon name={icon} size={16} /> {children}
    </button>
  )

  if (view === 'running') return <RunningStory onComplete={onComplete} />

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '88vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Icon name="sparkles" size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', lineHeight: 1 }}>New analysis</h2>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>
        </div>

        <div style={{ padding: '22px 24px 26px' }}>
          {/* Job description */}
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 10px' }}>Job description</p>
          {jd ? <SourceChip icon={jd.kind === 'url' ? 'globe' : 'file-text'} label={jd.label} onClear={() => { setJd(null); setJdMode(null); setJdUrl('') }} />
            : jdMode === 'url' ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                  <Icon name="globe" size={16} color="var(--text-muted)" />
                  <input autoFocus value={jdUrl} onChange={e => setJdUrl(e.target.value)} placeholder="https://careers.example.com/role" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)' }} />
                </div>
                <Button size="sm" onClick={() => jdUrl.trim() && setJd({ kind: 'url', label: jdUrl.trim() })}>Fetch</Button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <OptBtn icon="download" onClick={() => setJd({ kind: 'pdf', label: 'consulting-pm-jd.pdf' })}>Upload PDF</OptBtn>
                <OptBtn icon="globe" onClick={() => setJdMode('url')}>From URL</OptBtn>
              </div>
            )}

          {/* Résumé */}
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '22px 0 10px' }}>Choose a résumé</p>
          {resume ? <SourceChip icon={resume.kind === 'url' ? 'globe' : 'file-text'} label={resume.label} onClear={() => setResume(null)} />
            : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
                  {saved.map(r => (
                    <button key={r} onClick={() => setResume({ kind: 'saved', label: r })} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', padding: '11px 13px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      <Icon name="file-text" size={16} color="var(--text-muted)" /> {r}
                      <Badge tone="neutral" subtle style={{ marginLeft: 'auto' }}>Saved</Badge>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <OptBtn icon="download" onClick={() => setResume({ kind: 'pdf', label: 'fernando-resume.pdf' })}>Upload PDF</OptBtn>
                  <OptBtn icon="globe" onClick={() => setResume({ kind: 'url', label: 'linkedin.com/in/fernando' })}>From URL</OptBtn>
                </div>
              </div>
            )}

          <Button onClick={run} disabled={!ready} leftIcon={<Icon name="sparkles" size={16} />} style={{ width: '100%', marginTop: 24 }}>Run analysis</Button>
          {!ready && <p style={{ textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', margin: '10px 0 0' }}>add a job description and a résumé to begin</p>}
        </div>
      </div>
    </div>
  )
}

// Storytelling loading screen — landing-themed, playful, advances through beats.
function RunningStory({ onComplete }) {
  const beats = [
    { icon: 'globe', line: 'Reading the job description…', sub: 'Pulling out responsibilities, must-haves, and nice-to-haves.' },
    { icon: 'book-open', line: 'Matching your experience…', sub: 'Lining your résumé up against every requirement.' },
    { icon: 'compass', line: 'Scoring the fit…', sub: 'Where you shine, where to prepare.' },
    { icon: 'sparkles', line: 'Pinning it to the board…', sub: 'Laying out your post-it match cards.' },
  ]
  const [step, setStep] = React.useState(0)
  React.useEffect(() => {
    if (step >= beats.length) { const t = setTimeout(onComplete, 700); return () => clearTimeout(t) }
    const t = setTimeout(() => setStep(s => s + 1), 1150)
    return () => clearTimeout(t)
  }, [step])
  const { Icon } = window.CareerCoach20_a155a5
  const cur = beats[Math.min(step, beats.length - 1)]
  const done = step >= beats.length

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'var(--bg-page)', backgroundImage: 'radial-gradient(circle, var(--bg-page-dot) 1px, transparent 1px)', backgroundSize: 'var(--dot-grid-size) var(--dot-grid-size)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 }}>
      <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', boxShadow: 'var(--shadow-raised)', animation: 'cc-companionPop 0.3s var(--ease-settle)' }} key={cur.icon}>
        <Icon name={done ? 'check' : cur.icon} size={38} />
      </div>
      <div style={{ textAlign: 'center', maxWidth: 460 }}>
        <h2 style={{ margin: '0 0 10px', fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }} key={cur.line}>{done ? 'Your analysis is ready' : cur.line}</h2>
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--text-secondary)' }}>{done ? 'Opening your match board…' : cur.sub}</p>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {beats.map((b, i) => (
          <span key={i} style={{ width: i === Math.min(step, beats.length - 1) && !done ? 26 : 8, height: 8, borderRadius: 99, background: i < step || done ? 'var(--accent)' : 'var(--track)', transition: 'all var(--dur-base) var(--ease-out)' }} />
        ))}
      </div>
    </div>
  )
}
window.NewAnalysisModal = NewAnalysisModal
