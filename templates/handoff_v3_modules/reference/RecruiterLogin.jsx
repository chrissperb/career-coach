// Enterprise login — shown when someone opens Recruiter Mode. Same look & feel
// as the candidate "sync across devices" card, but firm-first: pick your company
// (branded cards), then enter the firm password. Once upon ♻️ is invite-only via
// an access code. On success → the firm's Pipeline.
function RecruiterLogin({ onAuthed, onClose }) {
  const { Icon, Button } = window.CareerCoach20_a155a5
  // Firm brandmarks — wordmark-style lockups (approximations; swap for real SVG logos).
  const BrandMark = ({ id, size = 52 }) => {
    if (id === 'applyi') return (
      <span style={{ display: 'inline-flex', alignItems: 'center', height: size, padding: '0 14px', borderRadius: 12, background: '#4f46e5', color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.42, fontWeight: 800, letterSpacing: '-0.02em' }}>
        applyi<span style={{ color: '#c7d2fe' }}>.</span>
      </span>
    )
    if (id === 'steps') return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: size, padding: '0 14px', borderRadius: 12, background: '#0b1220', fontFamily: 'var(--font-body)', fontSize: size * 0.34, fontWeight: 700 }}>
        <svg width={size * 0.4} height={size * 0.4} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20 L10 20 L10 14 L15 14 L15 8 L20 8 L20 4" stroke="#0ea5e9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"></path></svg>
        <span style={{ color: '#fff' }}>Steps<span style={{ color: '#0ea5e9' }}> Talent</span></span>
      </span>
    )
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: size, padding: '0 14px', borderRadius: 12, background: '#16a34a', color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.3, fontWeight: 700 }}>
        <span style={{ fontSize: size * 0.42 }}>♻️</span> Once upon
      </span>
    )
  }
  const firms = window.CC_SEED.firms
  const cards = firms.filter(f => !f.generic)
  const [picked, setPicked] = React.useState(null) // firm id
  const [code, setCode] = React.useState('')        // access-code path (Once upon)
  const [pass, setPass] = React.useState('')
  const [err, setErr] = React.useState(false)

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const firm = firms.find(f => f.id === picked)
  function submitPass() {
    if (firm && pass === firm.password) onAuthed(firm)
    else setErr(true)
  }
  function submitCode() {
    const match = firms.find(f => f.password === code.trim())
    if (match) onAuthed(match)
    else setErr(true)
  }

  const field = { width: '100%', boxSizing: 'border-box', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '12px 13px', fontFamily: 'var(--font-body)', fontSize: 15, color: 'var(--text-primary)', outline: 'none' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(10,7,4,0.82)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(480px, 100%)', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)', padding: '34px 30px', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={17} /></button>

        {/* Co-brand mark */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, marginBottom: 16 }}>
          <div className="cc-believe" style={{ width: 46, height: 46, borderRadius: 'var(--radius-md)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--text-muted)' }}>×</span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-secondary)' }}>your firm</span>
        </div>

        {!picked ? (
          <React.Fragment>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', lineHeight: 1.05 }}>Recruiter sign in</h2>
            <p style={{ margin: '0 0 22px', fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', textAlign: 'center' }}>Choose your firm to enter your Enterprise workspace.</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              {cards.map(f => (
                <button key={f.id} onClick={() => { setPicked(f.id); setErr(false); setPass('') }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '22px 14px', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', cursor: 'pointer', transition: 'border-color var(--dur-base) ease, transform var(--dur-fast) ease' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = f.accent; e.currentTarget.style.transform = 'translateY(-2px)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-card)'; e.currentTarget.style.transform = 'none' }}>
                  <BrandMark id={f.id} size={52} />
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center', lineHeight: 1.2 }}>{f.name}</span>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>{f.region}</span>
                </button>
              ))}
            </div>

            {/* Invite-only access code (Once upon ♻️) */}
            <div style={{ borderTop: '1px dashed var(--border-card)', paddingTop: 14 }}>
              <p style={{ margin: '0 0 8px', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', textAlign: 'center' }}>Invited by access code?</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={code} onChange={e => { setCode(e.target.value); setErr(false) }} onKeyDown={e => e.key === 'Enter' && submitCode()} placeholder="Enter access code" style={field} />
                <Button onClick={submitCode} disabled={!code.trim()}>Enter</Button>
              </div>
              {err && !picked && <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 12.5, color: '#dc2626', textAlign: 'center' }}>That code didn't match — check with your admin.</p>}
            </div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <BrandMark id={firm.id} size={60} />
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>{firm.name}</h2>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>Enter your firm password to continue.</p>
            </div>
            <input autoFocus type="password" value={pass} onChange={e => { setPass(e.target.value); setErr(false) }} onKeyDown={e => e.key === 'Enter' && submitPass()} placeholder="Firm password" style={{ ...field, borderColor: err ? '#dc2626' : 'var(--border-input)', marginBottom: err ? 8 : 14 }} />
            {err && <p style={{ margin: '0 0 14px', fontFamily: 'var(--font-body)', fontSize: 12.5, color: '#dc2626' }}>Wrong password — try again.</p>}
            <Button onClick={submitPass} disabled={!pass} style={{ width: '100%' }} leftIcon={<Icon name="briefcase" size={16} />}>Enter workspace</Button>
            <button onClick={() => { setPicked(null); setErr(false) }} style={{ display: 'block', margin: '12px auto 0', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-muted)' }}>← choose a different firm</button>
          </React.Fragment>
        )}

        <p style={{ margin: '20px 0 0', fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5, textAlign: 'center' }}>Enterprise access is provisioned per firm. Candidates don't need this — they sign in from their own workspace.</p>
      </div>
    </div>
  )
}
window.RecruiterLogin = RecruiterLogin
