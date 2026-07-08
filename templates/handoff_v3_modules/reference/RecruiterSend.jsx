// Send prep — the recruiter delivers a Career Coach prep package to their
// candidate AND grants platform access, co-branded "powered by {firm}". Two
// steps: compose (what's included, from the Dossier) → sent confirmation.
function RecruiterSend({ candidate, role, onClose }) {
  const { Icon, Button } = window.CareerCoach20_a155a5
  const F = window.CC_SEED.firm
  const [step, setStep] = React.useState('compose') // compose | sent
  const [grantAccess, setGrantAccess] = React.useState(true)
  const [note, setNote] = React.useState('')
  const score = candidate && role ? candidate.matches[role.id] : null

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const d = role ? role.dossier : {}
  const includes = role ? [
    { icon: 'file-text', label: 'Fit & gap analysis', on: score != null, detail: score != null ? score + '% match on file' : 'run one first' },
    { icon: 'users', label: 'Interview panel', on: d.panel && d.panel.length > 0, detail: d.panel && d.panel.length ? d.panel.length + ' people' : 'none in dossier' },
    { icon: 'briefcase', label: 'End client', on: !!d.endClient, detail: d.endClient || 'not set' },
    { icon: 'compass', label: 'Role Model', on: !!(d.roleModelUrl || d.roleModelNote), detail: (d.roleModelUrl || d.roleModelNote) ? 'who to study' : 'not set' },
  ] : []

  const CandAvatar = ({ size = 40 }) => (
    <span style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, background: candidate.avatarBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: size * 0.38, fontWeight: 700 }}>{candidate.name.split(' ').map(p => p[0]).join('')}</span>
  )

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 72, background: 'rgba(10,7,4,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(560px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Co-brand header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: '1px solid var(--border-card)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 26, height: 26, borderRadius: 6, background: F.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700 }}>{F.logo}</span>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{F.name}</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)' }}>×</span>
            <span style={{ width: 24, height: 24, borderRadius: 5, background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12 }}>CC</span>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={16} /></button>
        </div>

        {step === 'compose' ? (
          <div style={{ padding: '20px 22px 24px' }}>
            <h2 style={{ margin: '0 0 4px', fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>Send prep package</h2>
            <p style={{ margin: '0 0 18px', fontFamily: 'var(--font-body)', fontSize: 13.5, color: 'var(--text-secondary)' }}>Deliver a tailored Career Coach prep package to your candidate.</p>

            {/* Recipient */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', marginBottom: 16 }}>
              {candidate && <CandAvatar />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{candidate ? candidate.name : 'Select a candidate'}</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-secondary)' }}>for {role ? role.jobTitle + ' · ' + role.client : '—'}</div>
              </div>
              {score != null && <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 800, color: '#fff', background: score >= 90 ? '#16a34a' : score >= 70 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626', borderRadius: 99, padding: '3px 9px' }}>{score}%</span>}
            </div>

            {/* What's included (from Dossier) */}
            <p style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', margin: '0 0 8px' }}>In the package · from your dossier</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
              {includes.map(it => (
                <div key={it.label} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', opacity: it.on ? 1 : 0.55 }}>
                  <span style={{ width: 26, height: 26, borderRadius: 6, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: it.on ? 'color-mix(in srgb, #16a34a 15%, transparent)' : 'var(--track)', color: it.on ? '#16a34a' : 'var(--text-muted)' }}><Icon name={it.on ? 'check' : it.icon} size={14} /></span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{it.label}</div>
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Grant platform access */}
            <button onClick={() => setGrantAccess(g => !g)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 11, padding: '12px 14px', borderRadius: 'var(--radius-md)', background: grantAccess ? 'var(--surface-tint)' : 'var(--surface-input)', border: '1px solid ' + (grantAccess ? 'var(--border-tint)' : 'var(--border-input)'), cursor: 'pointer', textAlign: 'left', marginBottom: 14 }}>
              <span style={{ width: 34, height: 20, borderRadius: 99, flexShrink: 0, background: grantAccess ? 'var(--accent)' : 'var(--track)', position: 'relative', transition: 'background var(--dur-base) ease' }}>
                <span style={{ position: 'absolute', top: 2, left: grantAccess ? 16 : 2, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left var(--dur-base) var(--ease-out)' }} />
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>Grant full platform access</div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-secondary)' }}>{candidate ? candidate.name.split(' ')[0] : 'They'} can run mock interviews, cue cards & builders — powered by {F.name}.</div>
              </div>
            </button>

            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={`A note from your recruiter at ${F.name}…`} style={{ width: '100%', boxSizing: 'border-box', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '10px 12px', fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.5, color: 'var(--text-primary)', outline: 'none', resize: 'vertical', marginBottom: 18 }} />

            <Button onClick={() => setStep('sent')} disabled={!candidate || !role} leftIcon={<Icon name="send" size={15} />} style={{ width: '100%' }}>Send to {candidate ? candidate.name.split(' ')[0] : 'candidate'}</Button>
          </div>
        ) : (
          <div style={{ padding: '34px 30px 30px', textAlign: 'center' }}>
            <div style={{ width: 68, height: 68, borderRadius: '50%', margin: '0 auto 16px', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a', boxShadow: 'var(--shadow-raised)' }}><Icon name="check" size={32} /></div>
            <h2 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}>Package on its way to {candidate.name.split(' ')[0]}</h2>
            <p style={{ margin: '0 auto 22px', maxWidth: 400, fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {candidate.name} gets an email from <strong>{F.name}</strong> with their prep package{grantAccess ? ' and a link to their own Career Coach workspace' : ''}. Everything is co-branded to your firm.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <Button variant="secondary" onClick={onClose}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
window.RecruiterSend = RecruiterSend
