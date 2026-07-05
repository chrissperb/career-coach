// Pay It Forward — the "I landed the job 🎉" flow: pick the job → verify via
// your LinkedIn announcement → make a donation → your headline goes to press
// (+ Hall of Fame if it's a big-brand landing).
function PayItForward({ jobId, onClose, onOpenChronicle }) {
  const { Icon, Button, Badge } = window.CareerCoach20_a155a5
  const jobs = window.CC_SEED.jobs
  const [step, setStep] = React.useState(0) // 0 job · 1 verify · 2 donate · 3 press
  const [pick, setPick] = React.useState(jobId || jobs[0].id)
  const [customCo, setCustomCo] = React.useState('')
  const [liUrl, setLiUrl] = React.useState('')
  const [verified, setVerified] = React.useState(false)
  const [amount, setAmount] = React.useState(20)
  const [custom, setCustom] = React.useState('')
  const job = jobs.find(j => j.id === pick)
  const company = customCo || job.company
  const isHof = window.CC_SEED.hofBrands.some(b => company.toLowerCase().includes(b.toLowerCase()))

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const Label = ({ children }) => <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 10px' }}>{children}</p>
  const steps = ['The job', 'Make it official', 'Pay it forward', 'Stop the presses']

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(600px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: '1px solid var(--border-card)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span style={{ fontSize: 22, lineHeight: 1 }}>🎉</span>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', lineHeight: 1 }}>I landed the job</h2>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>
        </div>

        {/* Step dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 24px 0' }}>
          {steps.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, background: i <= step ? 'var(--accent)' : 'var(--track)', color: i <= step ? 'var(--accent-contrast)' : 'var(--text-muted)' }}>{i < step ? '✓' : i + 1}</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: i === step ? 'var(--text-primary)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>{s}</span>
              {i < steps.length - 1 && <span style={{ width: 18, height: 1, background: 'var(--border-card)' }} />}
            </div>
          ))}
        </div>

        <div style={{ padding: '20px 24px 26px' }}>
          {step === 0 && (
            <div>
              <Label>Which role did you land?</Label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                {jobs.map(j => (
                  <button key={j.id} onClick={() => setPick(j.id)} style={{ display: 'flex', alignItems: 'center', gap: 11, width: '100%', textAlign: 'left', padding: '11px 13px', borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid ' + (pick === j.id ? 'var(--accent)' : 'var(--border-card)'), background: pick === j.id ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                    <span style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: j.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700 }}>{j.logo}</span>
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{j.jobTitle}</span>
                      <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)' }}>{j.company}</span>
                    </span>
                    {pick === j.id && <Icon name="check" size={17} color="#16a34a" />}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                <Icon name="briefcase" size={15} color="var(--text-muted)" />
                <input value={customCo} onChange={e => setCustomCo(e.target.value)} placeholder="Different company? Type it here" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
              </div>
              <Button style={{ width: '100%', marginTop: 18 }} rightIcon={<Icon name="arrow-right" size={16} />} onClick={() => setStep(1)}>That's the one</Button>
            </div>
          )}

          {step === 1 && (
            <div>
              <Label>Make it official</Label>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 14px' }}>
                Paste the link to your LinkedIn announcement — the "I'm happy to share…" post or your updated profile. If you told LinkedIn, that's good enough for us.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid ' + (verified ? '#16a34a' : 'var(--border-input)') }}>
                  <Icon name="linkedin" size={16} color="#38bdf8" />
                  <input autoFocus value={liUrl} onChange={e => { setLiUrl(e.target.value); setVerified(false) }} placeholder="https://www.linkedin.com/posts/you_new-role…" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-primary)' }} />
                  {verified && <Icon name="check" size={16} color="#16a34a" />}
                </div>
                {!verified && <Button size="sm" disabled={!liUrl.trim()} onClick={() => setVerified(true)}>Verify</Button>}
              </div>
              {verified && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: '10px 13px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
                  <Icon name="check" size={16} color="#16a34a" />
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-tint)' }}>Announcement found — <strong>{job.jobTitle}</strong> at <strong>{company}</strong>. Congratulations!</span>
                </div>
              )}
              <Button style={{ width: '100%', marginTop: 18 }} disabled={!verified} rightIcon={<Icon name="arrow-right" size={16} />} onClick={() => setStep(2)}>Continue</Button>
            </div>
          )}

          {step === 2 && (
            <div>
              <Label>Pay it forward</Label>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                Everything here was free for you — analysis, prep, the dossier, the builders. Your donation funds the next person's search. Any amount; entirely optional.
              </p>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                {[5, 20, 50].map(v => (
                  <button key={v} onClick={() => { setAmount(v); setCustom('') }} style={{ flex: 1, padding: '14px 8px', borderRadius: 'var(--radius-md)', cursor: 'pointer', textAlign: 'center', border: '1px solid ' + (amount === v && !custom ? 'var(--accent)' : 'var(--border-card)'), background: amount === v && !custom ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                    <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>${v}</span>
                    <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{v === 5 ? 'a coffee' : v === 20 ? 'most common' : 'a full boost'}</span>
                  </button>
                ))}
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 4, padding: '0 12px', borderRadius: 'var(--radius-md)', border: '1px solid ' + (custom ? 'var(--accent)' : 'var(--border-card)'), background: custom ? 'var(--surface-tint)' : 'var(--surface-input)' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text-muted)' }}>$</span>
                  <input value={custom} onChange={e => setCustom(e.target.value.replace(/[^0-9]/g, ''))} placeholder="you pick" style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }} />
                </div>
              </div>
              <Button style={{ width: '100%' }} leftIcon={<span style={{ fontSize: 15 }}>💛</span>} onClick={() => setStep(3)}><span style={{ whiteSpace: 'nowrap' }}>Donate ${custom || amount} & go to press</span></Button>
              <button onClick={() => setStep(3)} style={{ display: 'block', margin: '12px auto 0', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>not today — take me to press anyway</button>
            </div>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--accent-hover)', margin: '0 0 14px' }}>stop the presses — you're in the next edition</p>
              {/* Headline clipping preview */}
              <div style={{ position: 'relative', textAlign: 'left', background: '#f5efdd', border: '1px solid #d8cba6', padding: '18px 20px', transform: 'rotate(-1deg)', boxShadow: 'var(--shadow-postit)', margin: '0 auto 16px', maxWidth: 440 }}>
                <div style={{ fontFamily: 'Georgia, serif', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8a7a54', borderBottom: '1px solid #d8cba6', paddingBottom: 5, marginBottom: 9, display: 'flex', justifyContent: 'space-between' }}>
                  <span>The Career Chronicle</span><span>July 2026 edition</span>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span style={{ width: 44, height: 44, borderRadius: 4, flexShrink: 0, background: '#5b4423', color: '#f5efdd', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, filter: 'grayscale(1) contrast(1.1)' }}>FA</span>
                  <div>
                    <div style={{ fontFamily: 'Georgia, serif', fontSize: 19, fontWeight: 700, color: '#2a2113', lineHeight: 1.15 }}>{window.CC_SEED.candidate} lands {job.jobTitle} at {company}</div>
                    <div style={{ fontFamily: 'Georgia, serif', fontSize: 12, fontStyle: 'italic', color: '#6b5c38', marginTop: 4 }}>Reported {new Date().toLocaleDateString('en-US', { month: 'long' })} 2026 · via CareerCoach · connect on LinkedIn</div>
                  </div>
                </div>
                {isHof && <span style={{ position: 'absolute', top: -12, right: -10, transform: 'rotate(8deg)', fontSize: 26 }}>⭐</span>}
              </div>
              {isHof && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 'var(--radius-full)', background: 'linear-gradient(90deg,#78350f,#b45309)', color: '#fde68a', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
                  ⭐ {company} — you just made the Hall of Fame
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <Button onClick={() => { onClose(); onOpenChronicle && onOpenChronicle() }} rightIcon={<Icon name="external-link" size={15} />} style={{ whiteSpace: 'nowrap' }}>Read the Chronicle</Button>
                <Button variant="secondary" onClick={onClose}>Done</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
window.PayItForward = PayItForward
