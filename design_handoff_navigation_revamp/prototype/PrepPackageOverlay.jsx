// Prep Package overlay — the "Special Delivery" interview dossier flow.
function PrepPackageOverlay({ onClose }) {
  const { Icon, Button, ScoreGauge, StampLabel } = window.CareerCoach20_a155a5
  const S = window.CC_SEED
  const [view, setView] = React.useState('edit') // edit | paper
  const [people, setPeople] = React.useState([
    { url: '', role: 'Recruiter' },
    { url: '', role: 'Hiring Manager' },
  ])
  const roles = ['Recruiter', 'Hiring Manager', 'Team Lead', 'Panel Interviewer', 'Skip-level / Bar Raiser']

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,7,4,0.94)', backdropFilter: 'blur(3px)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 24px', borderBottom: '1px solid rgba(122,83,28,0.4)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icon name="file-text" size={20} color="#fcd34d" />
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: '#f0e4d0' }}>Prep Package</span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: '#7a6050' }}>· {S.jobTitle} @ {S.company}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {view === 'paper' && <Button size="sm" variant="secondary" leftIcon={<Icon name="printer" size={15} />}>Print</Button>}
          <button onClick={onClose} aria-label="Close" style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid rgba(122,83,28,0.5)', background: 'rgba(45,31,22,0.6)', color: '#c09a70', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={18} /></button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 24px' }}>
        {view === 'edit' ? (
          <div style={{ maxWidth: 620, margin: '0 auto' }}>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: '#e0d4c0', margin: '0 0 4px' }}>Who are you interviewing with?</p>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: '#9a8266', margin: '0 0 20px', lineHeight: 1.5 }}>Paste each person's LinkedIn URL and tag their role. We read the name from the link — we can't open LinkedIn itself, so add a note if you want it sharper.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {people.map((p, i) => (
                <div key={i} style={{ display: 'flex', gap: 8 }}>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 'var(--radius-md)', background: '#231812', border: '1px solid #4a3020', padding: '9px 12px' }}>
                    <Icon name="linkedin" size={16} color="#38bdf8" />
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#7a6050' }}>https://www.linkedin.com/in/jane-doe/</span>
                  </div>
                  <select defaultValue={p.role} style={{ borderRadius: 'var(--radius-md)', background: '#231812', border: '1px solid #4a3020', color: '#c09a70', fontFamily: 'var(--font-body)', fontSize: 13, padding: '0 10px' }}>
                    {roles.map(r => <option key={r}>{r}</option>)}
                  </select>
                  <button onClick={() => setPeople(people.filter((_, idx) => idx !== i))} style={{ border: 'none', background: 'transparent', color: '#7a6050', cursor: 'pointer', padding: 6 }}><Icon name="trash" size={16} /></button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 18, margin: '14px 0 24px', flexWrap: 'wrap' }}>
              <button onClick={() => setPeople([...people, { url: '', role: 'Panel Interviewer' }])} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, color: '#818cf8' }}><Icon name="plus" size={14} /> Add interviewer</button>
              <button style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, color: '#34d399' }}><Icon name="plus" size={14} /> Add end client</button>
              <button style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, color: '#a78bfa' }}><Icon name="plus" size={14} /> Add referral</button>
            </div>
            <button onClick={() => setView('paper')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 22px', borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 600, color: '#fff', background: 'linear-gradient(90deg,#d97706,#ea580c)' }}><Icon name="sparkles" size={16} /> Generate prep package</button>
          </div>
        ) : (
          <PrepPaper onBack={() => setView('edit')} />
        )}
      </div>
    </div>
  )
}

// The generated dossier on a sheet of paper inside an open manila folder.
function PrepPaper({ onBack }) {
  const { Icon, ScoreGauge, StampLabel, Button } = window.CareerCoach20_a155a5
  const S = window.CC_SEED
  const PAPER_NOISE = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.07'/%3E%3C/svg%3E\")"
  return (
    <div style={{ maxWidth: 800, margin: '0 auto', position: 'relative', paddingTop: 6 }}>
      <div style={{ position: 'absolute', left: -8, right: -8, top: -2, bottom: 12, borderRadius: 'var(--radius-lg)', background: 'linear-gradient(160deg,#e6d199,#dcc184)' }} />
      <div style={{ position: 'absolute', top: -6, left: 32, height: 16, width: 144, borderRadius: '6px 6px 0 0', background: '#e6d199' }} />
      <div style={{ position: 'relative', borderRadius: 'var(--radius-md)', padding: '40px 44px', background: '#faf6ea', backgroundImage: PAPER_NOISE + ', linear-gradient(180deg, rgba(255,255,255,0.45), rgba(255,250,235,0) 24%)', boxShadow: '0 12px 34px rgba(0,0,0,0.4), inset 0 0 80px rgba(120,90,40,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>CC</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22, color: '#5b4423' }}>Career Coach</div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9a7b48' }}>Prep Package</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <StampLabel size="lg" rotate={-3}>Interview Dossier</StampLabel>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: '#9a7b48' }}>May 4, 2026</span>
          </div>
        </div>

        <div style={{ paddingBottom: 18, marginBottom: 22, borderBottom: '3px double #cdb277' }}>
          <div style={{ float: 'right', marginLeft: 20, marginBottom: 4 }}>
            <ScoreGauge score={S.overallScore} size={108} track="#e7d8b0" textColor="#5b4423" subColor="#9a7b48" />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 24, color: '#5b4423', lineHeight: 1.1 }}>{S.candidate}</div>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#7a6b50' }}>{S.jobTitle} · {S.company} · Job {S.jobNumber}</div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: '#33291a', marginTop: 10 }}>{S.summary}</p>
          <div style={{ clear: 'both' }} />
        </div>

        <h2 style={{ fontFamily: 'var(--font-body)', fontSize: 18, fontWeight: 700, color: '#4a3413', borderBottom: '2px solid #d9c9a3', paddingBottom: 4, margin: '0 0 10px' }}>Your panel</h2>
        <ul style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#33291a', lineHeight: 1.7, paddingLeft: 20, margin: '0 0 18px' }}>
          <li><strong>Recruiter</strong> — open with your ISD tenure; they'll screen for the operating-rhythm fit.</li>
          <li><strong>Hiring Manager</strong> — lead with the DRM panel seat and the OMT dashboard as governance proof.</li>
        </ul>

        <h2 style={{ fontFamily: 'var(--font-body)', fontSize: 18, fontWeight: 700, color: '#4a3413', borderBottom: '2px solid #d9c9a3', paddingBottom: 4, margin: '0 0 10px' }}>Game plan</h2>
        <ol style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: '#33291a', lineHeight: 1.7, paddingLeft: 20, margin: '0 0 6px' }}>
          <li>Anchor every answer in the ISD operating rhythm you already run.</li>
          <li>Have one crisp financial-excellence story ready — it's your lightest card.</li>
          <li>Close by offering to demo the AI agent portfolio.</li>
        </ol>

        <div style={{ marginTop: 24 }}>
          <Button size="sm" variant="ghost" leftIcon={<Icon name="refresh" size={14} />} onClick={onBack}>Edit / regenerate</Button>
        </div>
      </div>
    </div>
  )
}
window.PrepPackageOverlay = PrepPackageOverlay
