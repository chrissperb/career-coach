// The Dossier — the recruiter's per-opening editor (a recruiter-side sibling of
// the candidate Prep Package). Captures hiring manager, interview panel, end
// client, the Role Model, and the recruiter's private "intangibles" (the read
// beyond the JD). Feeds the candidate's Prep Package when sent.
function RecruiterDossier({ role, onClose, onSend }) {
  const { Icon, Button } = window.CareerCoach20_a155a5
  const d = role.dossier
  const [panel, setPanel] = React.useState(d.panel.length ? d.panel : [{ name: '', role: 'Hiring Manager' }])
  const [hm, setHm] = React.useState(d.hiringManager)
  const [endClient, setEndClient] = React.useState(d.endClient)
  const [rmUrl, setRmUrl] = React.useState(d.roleModelUrl)
  const [rmNote, setRmNote] = React.useState(d.roleModelNote)
  const [intangibles, setIntangibles] = React.useState(d.intangibles)
  const roles = ['Recruiter (internal)', 'Hiring Manager', 'Team Lead', 'Panel Interviewer', 'Skip-level / Bar Raiser', 'End-client stakeholder']

  React.useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const Label = ({ children, hint }) => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '18px 0 8px' }}>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{children}</span>
      {hint && <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--text-muted)' }}>{hint}</span>}
    </div>
  )
  const field = { width: '100%', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)', padding: '10px 12px', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box' }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(10,7,4,0.78)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: 'min(640px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-raised)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '20px 24px', borderBottom: '1px solid var(--border-card)', position: 'sticky', top: 0, background: 'var(--surface-card)', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <span style={{ width: 40, height: 40, borderRadius: 10, flexShrink: 0, background: role.clientBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 15, fontWeight: 700 }}>{role.clientLogo}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon name="file-text" size={16} color="var(--accent)" />
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1, whiteSpace: 'nowrap' }}>The Dossier</h2>
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: 12.5, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{role.jobTitle} · {role.client}</div>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="x" size={17} /></button>
        </div>

        <div style={{ padding: '4px 24px 24px' }}>
          {/* Hiring manager + end client */}
          <Label>Hiring manager</Label>
          <input value={hm} onChange={e => setHm(e.target.value)} placeholder="Name — title" style={field} />
          <Label>End client</Label>
          <input value={endClient} onChange={e => setEndClient(e.target.value)} placeholder="Who the placement is really for" style={field} />

          {/* Interview panel */}
          <Label hint="who the candidate will face">Interview panel</Label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {panel.map((p, i) => (
              <div key={i} style={{ display: 'flex', gap: 8 }}>
                <input value={p.name} onChange={e => setPanel(panel.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} placeholder="Name or LinkedIn URL" style={{ ...field, flex: 1 }} />
                <select value={p.role} onChange={e => setPanel(panel.map((x, idx) => idx === i ? { ...x, role: e.target.value } : x))} style={{ ...field, width: 'auto', flexShrink: 0 }}>
                  {roles.map(r => <option key={r}>{r}</option>)}
                </select>
                <button onClick={() => setPanel(panel.filter((_, idx) => idx !== i))} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 6, flexShrink: 0 }}><Icon name="trash" size={16} /></button>
              </div>
            ))}
          </div>
          <button onClick={() => setPanel([...panel, { name: '', role: 'Panel Interviewer' }])} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--accent-hover)' }}><Icon name="plus" size={14} /> Add interviewer</button>

          {/* Role Model */}
          <Label hint="who's in the seat today">Role Model</Label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, ...({}) }}>
            <span style={{ display: 'flex', alignItems: 'center', paddingLeft: 12, color: '#0a66c2' }}><Icon name="linkedin" size={16} /></span>
            <input value={rmUrl} onChange={e => setRmUrl(e.target.value)} placeholder="LinkedIn of who holds this role today" style={{ ...field, marginLeft: -8 }} />
          </div>
          <textarea value={rmNote} onChange={e => setRmNote(e.target.value)} rows={2} placeholder="What great looks like — who the candidate should study and why." style={{ ...field, resize: 'vertical', fontFamily: 'var(--font-display)', fontSize: 16, lineHeight: 1.5 }} />

          {/* Intangibles — the precise-pitch read */}
          <Label hint="reads beyond the JD — private to your firm">Intangibles</Label>
          <div style={{ position: 'relative' }}>
            <textarea value={intangibles} onChange={e => setIntangibles(e.target.value)} rows={4} placeholder="What the JD won't tell the candidate. The real bar, the politics, the pitch angle that lands." style={{ ...field, resize: 'vertical', fontFamily: 'var(--font-display)', fontSize: 17, lineHeight: 1.55, background: 'var(--surface-tint)', borderColor: 'var(--border-tint)', color: 'var(--text-tint)' }} />
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <Icon name="sparkles" size={12} style={{ verticalAlign: '-1px' }} /> The panel, end client and Role Model flow into the candidate's Prep Package. Intangibles stay private to your firm and sharpen the match.
          </p>

          {/* Footer */}
          <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
            <Button variant="secondary" onClick={onClose} style={{ flex: 1 }}>Save dossier</Button>
            <Button onClick={() => onSend()} leftIcon={<Icon name="send" size={15} />} style={{ flex: 1 }}>Save & send prep</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
window.RecruiterDossier = RecruiterDossier
