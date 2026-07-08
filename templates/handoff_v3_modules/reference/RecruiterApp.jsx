// Recruiter (Enterprise) workspace — persona 3's paid space. A boutique staffing
// firm's command center: The Pipeline (openings), The Talent Pool (represented
// candidates), and The Bullseye (candidate×role match matrix). Firm-branded.
// Composes the Dossier + Send-prep modals (sibling files).
function RecruiterApp({ firm, onExit, onWorkAs }) {
  const { Icon, Button, Badge } = window.CareerCoach20_a155a5
  const F = firm || window.CC_SEED.firm
  const [view, setView] = React.useState('pipeline') // pipeline | pool | bullseye
  const [dossierRole, setDossierRole] = React.useState(null)
  const [addMode, setAddMode] = React.useState(null) // 'opening' | 'candidate'
  const [sendFor, setSendFor] = React.useState(null) // { candidate, role }
  const [focusRole, setFocusRole] = React.useState(null)

  const pipeline = window.CC_SEED.pipeline
  const pool = window.CC_SEED.pool

  const scoreColor = s => s >= 90 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'
  const stageColor = st => ({ Sourcing: '#8c7556', Screening: '#d97706', Submitted: '#2563eb', Interviewing: '#7c3aed', Offer: '#16a34a' }[st] || '#8c7556')
  const roleById = id => pipeline.find(r => r.id === id)
  const candForRole = roleId => pool.filter(c => c.matches[roleId] != null).map(c => ({ ...c, score: c.matches[roleId] })).sort((a, b) => b.score - a.score)
  const bestForRole = roleId => Math.max(...pool.map(c => c.matches[roleId] || 0))
  const bestForCand = c => Math.max(...Object.values(c.matches))

  const RoleLogo = ({ r, size = 34, radius = 9 }) => (
    <span style={{ width: size, height: size, borderRadius: radius, flexShrink: 0, background: r.clientBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 700 }}>{r.clientLogo}</span>
  )
  const CandAvatar = ({ c, size = 34 }) => (
    <span style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0, background: c.avatarBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: size * 0.38, fontWeight: 700 }}>{c.name.split(' ').map(p => p[0]).join('')}</span>
  )
  const prepChip = p => p === 'ready' ? { label: 'Prep ready', tone: 'blue' } : p === 'sent' ? { label: 'Prep sent', tone: 'green' } : null

  // Rolling "+" button — the production header pattern (label unrolls left on hover).
  const RollPlus = ({ label, onClick }) => (
    <button onClick={onClick} title={label} aria-label={label} className="cc-rollplus">
      <span className="lbl">{label}</span>
      <Icon name="plus" size={20} strokeWidth={2.5} />
    </button>
  )

  const NavBtn = ({ id, icon, label, count }) => {
    const on = view === id
    return (
      <button onClick={() => { setView(id); setFocusRole(null) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 15px', borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', background: on ? '#fbbf24' : 'transparent', color: on ? '#2c1f14' : 'var(--text-header-muted)' }}>
        <Icon name={icon} size={15} /> {label}
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: on ? 'rgba(44,31,20,0.15)' : 'var(--bg-header)', color: on ? '#2c1f14' : 'var(--text-header-muted)' }}>{count}</span>
      </button>
    )
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Firm-branded header */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '11px 26px', display: 'flex', alignItems: 'center', gap: 18 }}>
        <button onClick={onExit} title="Back to journeys" style={{ display: 'flex', alignItems: 'center', gap: 10, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
          <div className="cc-believe" style={{ width: 33, height: 33, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
        </button>
        {/* Firm co-brand lockup */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, paddingLeft: 16, borderLeft: '1px solid var(--border-header)' }}>
          <span style={{ width: 28, height: 28, borderRadius: 7, background: F.logoBg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700 }}>{F.logo}</span>
          <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#fef9ec', whiteSpace: 'nowrap' }}>{F.name}</div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 10.5, color: '#c89a64', display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="sparkles" size={9} /> {F.plan} · {F.seats} seats</div>
          </div>
        </div>
        <nav style={{ marginLeft: 'auto', display: 'flex', gap: 4, padding: 3, borderRadius: 'var(--radius-lg)', background: 'var(--bg-header-nav)' }}>
          <NavBtn id="pipeline" icon="briefcase" label="Pipeline" count={pipeline.length} />
          <NavBtn id="pool" icon="users" label="Talent Pool" count={pool.length} />
          <NavBtn id="bullseye" icon="compass" label="Bullseye" count={pool.length * pipeline.length} />
        </nav>
      </header>

      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '26px 30px 70px' }}>

        {/* ── PIPELINE ── */}
        {view === 'pipeline' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>The Pipeline</h1>
                <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>The openings in your book of business. Add a role, build its dossier, match your bench.</p>
              </div>
              <RollPlus label="Add opening" onClick={() => setAddMode('opening')} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
              {pipeline.map(r => {
                const cands = candForRole(r.id)
                const best = cands[0]
                const filled = ['hiringManager', 'endClient', 'intangibles'].filter(k => r.dossier[k]).length + (r.dossier.panel.length ? 1 : 0) + (r.dossier.roleModelUrl || r.dossier.roleModelNote ? 1 : 0)
                return (
                  <div key={r.id} style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                      <RoleLogo r={r} size={44} radius={11} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{r.jobTitle}</div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{r.client} · {r.location}</div>
                      </div>
                      <span style={{ flexShrink: 0, fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, color: stageColor(r.stage), background: `color-mix(in srgb, ${stageColor(r.stage)} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${stageColor(r.stage)} 35%, transparent)` }}>{r.stage}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="calendar" size={13} /> {r.openFor}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>💼 {r.fee}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="users" size={13} /> {cands.length} matched</span>
                    </div>
                    {best && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
                        <CandAvatar c={best} size={28} />
                        <span style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-tint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Top of bench: <strong>{best.name}</strong></span>
                        <span style={{ flexShrink: 0, fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 800, color: '#fff', background: scoreColor(best.score), borderRadius: 99, padding: '2px 8px' }}>{best.score}%</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                      <Button size="sm" variant="secondary" leftIcon={<Icon name="file-text" size={15} />} onClick={() => setDossierRole(r.id)} style={{ flex: 1 }}>
                        Dossier {filled > 0 && <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, fontWeight: 700, color: '#16a34a' }}>✓</span>}
                      </Button>
                      <Button size="sm" leftIcon={<Icon name="compass" size={15} />} onClick={() => { setView('bullseye'); setFocusRole(r.id) }} style={{ flex: 1 }}>Match bench</Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── TALENT POOL ── */}
        {view === 'pool' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <div>
                <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>The Talent Pool</h1>
                <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>The candidates you represent. Send each one a Career Coach prep package, powered by {F.name}.</p>
              </div>
              <RollPlus label="Add candidate" onClick={() => setAddMode('candidate')} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {pool.map(c => {
                const best = bestForCand(c)
                const bestRole = roleById(Object.keys(c.matches).find(k => c.matches[k] === best))
                const chip = prepChip(c.prep)
                return (
                  <div key={c.id} style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <CandAvatar c={c} size={46} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{c.name}</div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{c.title}</div>
                      </div>
                      {chip && <Badge tone={chip.tone} subtle>{chip.label}</Badge>}
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="map-pin" size={13} /> {c.location}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>{Object.keys(c.matches).length} roles matched</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                      <span style={{ flexShrink: 0, fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 800, color: '#fff', background: scoreColor(best), borderRadius: 99, padding: '2px 8px' }}>{best}%</span>
                      <span style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>best fit: {bestRole ? bestRole.jobTitle : '—'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                      <Button size="sm" variant="secondary" leftIcon={<Icon name="user" size={15} />} onClick={() => onWorkAs && onWorkAs(c.id, c.name)} style={{ flex: 1 }}>Work as</Button>
                      <Button size="sm" leftIcon={<Icon name="send" size={14} />} onClick={() => setSendFor({ candidate: c, role: bestRole })} style={{ flex: 1 }}>Send prep</Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ── BULLSEYE (match matrix + role focus) ── */}
        {view === 'bullseye' && (
          <div>
            <div style={{ marginBottom: 18 }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>The Bullseye</h1>
              <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>Every candidate against every opening. Click a role to focus its ranked bench and Role Model.</p>
            </div>

            {/* Matrix */}
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', background: 'var(--surface-card)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: `220px repeat(${pipeline.length}, minmax(120px, 1fr))`, minWidth: 'fit-content' }}>
                {/* header row */}
                <div style={{ position: 'sticky', left: 0, zIndex: 2, background: 'var(--surface-input)', borderBottom: '1px solid var(--border-card)', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Candidate ╲ Role</div>
                {pipeline.map(r => (
                  <button key={r.id} onClick={() => setFocusRole(focusRole === r.id ? null : r.id)} style={{ borderBottom: '1px solid var(--border-card)', borderLeft: '1px solid var(--border-card)', borderTop: 'none', borderRight: 'none', padding: '10px 8px', cursor: 'pointer', background: focusRole === r.id ? 'var(--surface-tint)' : 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                    <RoleLogo r={r} size={28} radius={7} />
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', textAlign: 'center', lineHeight: 1.2 }}>{r.jobTitle}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--text-muted)' }}>{r.client}</span>
                  </button>
                ))}
                {/* rows */}
                {pool.map(c => (
                  <React.Fragment key={c.id}>
                    <div style={{ position: 'sticky', left: 0, zIndex: 1, background: 'var(--surface-card)', borderBottom: '1px solid var(--border-card)', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 9 }}>
                      <CandAvatar c={c} size={28} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</div>
                      </div>
                    </div>
                    {pipeline.map(r => {
                      const s = c.matches[r.id]
                      const isBest = s != null && s === bestForRole(r.id)
                      return (
                        <div key={r.id} style={{ borderBottom: '1px solid var(--border-card)', borderLeft: '1px solid var(--border-card)', padding: '10px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: focusRole === r.id ? 'color-mix(in srgb, var(--surface-tint) 60%, transparent)' : 'transparent' }}>
                          {s == null ? (
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)', opacity: 0.4 }}>—</span>
                          ) : (
                            <span title={isBest ? 'Top of bench for this role' : undefined} style={{ position: 'relative', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 800, color: '#fff', background: scoreColor(s), borderRadius: 99, padding: '3px 10px', boxShadow: isBest ? '0 0 0 2px var(--surface-card), 0 0 0 4px ' + scoreColor(s) : 'none' }}>
                              {s}%{isBest && <span style={{ position: 'absolute', top: -7, right: -7, fontSize: 11 }}>🎯</span>}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Role focus */}
            {focusRole && (() => {
              const r = roleById(focusRole)
              const cands = candForRole(r.id)
              return (
                <div style={{ marginTop: 22, background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--border-card)' }}>
                    <RoleLogo r={r} size={40} radius={10} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>{r.jobTitle}</div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{r.client} · ranked bench</div>
                    </div>
                    <Button size="sm" variant="secondary" leftIcon={<Icon name="file-text" size={15} />} onClick={() => setDossierRole(r.id)}>Open dossier</Button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 0 }}>
                    {/* Ranked bench */}
                    <div style={{ padding: '8px 0' }}>
                      {cands.map((c, i) => (
                        <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px' }}>
                          <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-muted)', width: 18 }}>{i + 1}</span>
                          <CandAvatar c={c} size={32} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{c.title}</div>
                          </div>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 800, color: '#fff', background: scoreColor(c.score), borderRadius: 99, padding: '2px 9px' }}>{c.score}%</span>
                          <Button size="sm" variant="ghost" leftIcon={<Icon name="send" size={14} />} onClick={() => setSendFor({ candidate: c, role: r })}>Send</Button>
                        </div>
                      ))}
                    </div>
                    {/* Role Model panel */}
                    <div style={{ borderLeft: '1px solid var(--border-card)', padding: '16px 20px', background: 'var(--surface-input)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                        <Icon name="compass" size={16} color="var(--accent)" />
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--text-primary)' }}>Role Model</span>
                      </div>
                      {r.dossier.roleModelUrl || r.dossier.roleModelNote ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {r.dossier.roleModelUrl && (
                            <a href={r.dossier.roleModelUrl} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#0a66c2', textDecoration: 'none' }}><Icon name="linkedin" size={15} /> Who's in the seat today</a>
                          )}
                          {r.dossier.roleModelNote && <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>{r.dossier.roleModelNote}</p>}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)' }}>No role model set — add one in the dossier so candidates know who to study.</p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        )}
      </div>

      {dossierRole && <window.RecruiterDossier role={roleById(dossierRole)} onClose={() => setDossierRole(null)} onSend={c => { setDossierRole(null); setSendFor({ candidate: c || null, role: roleById(dossierRole) }) }} />}
      {sendFor && <window.RecruiterSend candidate={sendFor.candidate} role={sendFor.role} onClose={() => setSendFor(null)} />}
      {addMode && <window.RecruiterAdd mode={addMode} onClose={() => setAddMode(null)} onDone={matched => { setAddMode(null); if (matched) { setView('bullseye'); setFocusRole(null) } }} />}
    </div>
  )
}
window.RecruiterApp = RecruiterApp
