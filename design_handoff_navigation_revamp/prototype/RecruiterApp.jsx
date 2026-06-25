// Recruiter workspace — persona 3's own space (you stay here once chosen). Mirror
// the candidate shell: a top-right picker (here it switches client roles) + the
// selected role's candidate pipeline, ranked by fit.
function RecruiterApp({ onExit }) {
  const { Badge, Button, Icon } = window.CareerCoach20_a155a5
  const clients = window.CC_SEED.clients
  const [clientId, setClientId] = React.useState(clients[0].id)
  const [open, setOpen] = React.useState(false)
  const client = clients.find(c => c.id === clientId)
  const ranked = [...client.candidates].sort((a, b) => b.score - a.score)
  const ring = s => s >= 90 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'

  const Logo = ({ c, size = 30, radius = 8 }) => (
    <span style={{ width: size, height: size, borderRadius: radius, flexShrink: 0, background: c.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 700 }}>{c.logo}</span>
  )

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header — recruiter shell. Top-right picker switches client roles. */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '11px 26px', display: 'flex', alignItems: 'center', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 33, height: 33, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
          <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', padding: '2px 6px', borderRadius: 4, background: '#fbbf24', color: '#2c1f14', marginLeft: 4 }}>Recruiter</span>
        </div>
        <div style={{ marginLeft: 'auto', position: 'relative' }}>
          <button onClick={() => setOpen(o => !o)} style={{ display: 'flex', alignItems: 'center', gap: 10, borderRadius: 'var(--radius-md)', padding: '6px 10px', cursor: 'pointer', width: 'min(420px,38vw)', minWidth: 240, background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)' }}>
            <Logo c={client} />
            <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, textAlign: 'left', lineHeight: 1.2, flex: 1 }}>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#fef9ec', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{client.role}</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-header-muted)' }}>{client.name} · {client.candidates.length} candidates</span>
            </span>
            <Icon name="chevron-down" size={16} color="var(--text-header-muted)" />
          </button>
          {open && (
            <React.Fragment>
              <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
              <div style={{ position: 'absolute', right: 0, marginTop: 6, width: 420, maxWidth: '90vw', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-raised)', zIndex: 50, padding: 6, background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
                {clients.map(c => (
                  <button key={c.id} onClick={() => { setClientId(c.id); setOpen(false) }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', borderRadius: 'var(--radius-md)', textAlign: 'left', cursor: 'pointer', border: 'none', background: c.id === clientId ? 'var(--surface-tint)' : 'transparent' }}>
                    <Logo c={c} size={36} radius={9} />
                    <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{c.role}</span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{c.name} · open {c.openFor}</span>
                    </span>
                    {c.id === clientId && <Icon name="check" size={16} color="#16a34a" />}
                  </button>
                ))}
                <button onClick={() => setOpen(false)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px', marginTop: 4, borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-card)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--accent-hover)' }}>
                  <Icon name="plus" size={15} /> New role
                </button>
              </div>
            </React.Fragment>
          )}
        </div>
      </header>

      {/* Role context + pipeline */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 30px 60px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <span style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#2563eb22', color: '#2563eb' }}><Icon name="briefcase" size={22} /></span>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{client.role}</h1>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', marginTop: 1 }}>{client.name} · open {client.openFor} · {client.candidates.length} candidates</div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            <Button size="sm" variant="secondary" leftIcon={<Icon name="file-text" size={15} />} style={{ whiteSpace: 'nowrap' }}>Interview kit</Button>
            <Button size="sm" leftIcon={<Icon name="plus" size={15} />} style={{ whiteSpace: 'nowrap' }}>Add candidate</Button>
          </div>
        </div>

        <div style={{ border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--surface-card)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 130px 130px 120px', gap: 12, padding: '11px 18px', borderBottom: '1px solid var(--border-card)', background: 'var(--surface-input)', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
            <span>#</span><span>Candidate</span><span>Match</span><span>Status</span><span></span>
          </div>
          {ranked.map((c, i) => (
            <div key={c.name} style={{ display: 'grid', gridTemplateColumns: '40px 1fr 130px 130px 120px', gap: 12, padding: '13px 18px', alignItems: 'center', borderBottom: i < ranked.length - 1 ? '1px solid var(--border-card)' : 'none' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-muted)' }}>{i + 1}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--text-tint)' }}>{c.name.split(' ').map(p => p[0]).join('')}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{c.name}</span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 44, height: 6, borderRadius: 99, background: 'var(--track)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: c.score + '%', background: ring(c.score) }} /></span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{c.score}%</span>
              </span>
              <span><Badge tone={c.statusTone} subtle>{c.status}</Badge></span>
              <button style={{ justifySelf: 'start', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                Work as <Icon name="arrow-right" size={13} />
              </button>
            </div>
          ))}
        </div>

        <button onClick={onExit} style={{ marginTop: 22, display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>
          <Icon name="chevron-right" size={14} style={{ transform: 'rotate(180deg)' }} /> Back to journey select
        </button>
      </div>
    </div>
  )
}
window.RecruiterApp = RecruiterApp
