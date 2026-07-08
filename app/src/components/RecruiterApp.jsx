import { useState } from 'react'
import { Briefcase, Users, Compass, FileText, Send, User, Calendar, MapPin, Plus, Linkedin, LogOut } from 'lucide-react'
import RecruiterDossier from './RecruiterDossier.jsx'
import RecruiterSend from './RecruiterSend.jsx'
import RecruiterAdd from './RecruiterAdd.jsx'
import { POOL, PIPELINE } from '../data/v3seed.js'
import { useLang } from '../i18n.jsx'

// Recruiter (Enterprise) workspace — persona 3's paid space. A boutique staffing
// firm's command center: The Pipeline (openings), The Talent Pool (represented
// candidates), and The Bullseye (candidate×role match matrix). Firm-branded from
// login through the send flow. Composes the Dossier + Send-prep + Add modals.

const scoreColor = s => s >= 90 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'
const stageColor = st => ({ Sourcing: '#8c7556', Screening: '#d97706', Submitted: '#2563eb', Interviewing: '#7c3aed', Offer: '#16a34a' }[st] || '#8c7556')

export const RoleLogo = ({ r, size = 34, radius = 9 }) => (
  <span className="flex items-center justify-center shrink-0" style={{ width: size, height: size, borderRadius: radius, background: r.clientBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 700 }}>{r.clientLogo}</span>
)
export const CandAvatar = ({ c, size = 34 }) => (
  <span className="flex items-center justify-center shrink-0" style={{ width: size, height: size, borderRadius: '50%', background: c.avatarBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.38, fontWeight: 700 }}>{c.name.split(' ').map(p => p[0]).join('')}</span>
)
export const ScorePill = ({ s, best }) => (
  <span title={best ? 'Top of bench for this role' : undefined} className="relative shrink-0" style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 800, color: '#fff', background: scoreColor(s), borderRadius: 99, padding: '2px 8px', boxShadow: best ? '0 0 0 2px var(--surface-card), 0 0 0 4px ' + scoreColor(s) : 'none' }}>
    {s}%{best && <span className="absolute" style={{ top: -8, right: -8, fontSize: 11 }}>🎯</span>}
  </span>
)

// Secondary + primary small buttons shared by the hub cards.
const btnSecondary = { border: '1px solid var(--border-card)', background: 'var(--surface-input)', color: 'var(--text-primary)' }
const btnPrimary = { border: 'none', background: 'var(--accent)', color: 'var(--accent-contrast)' }
function Btn({ primary, ghost, onClick, children, style }) {
  return (
    <button onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 font-semibold transition-all hover:opacity-90"
      style={{ padding: ghost ? '6px 10px' : '9px 12px', borderRadius: 'var(--radius-md)', fontSize: 13, ...(ghost ? { border: 'none', background: 'transparent', color: 'var(--accent-hover)' } : primary ? btnPrimary : btnSecondary), ...style }}>
      {children}
    </button>
  )
}

// Rolling "+" — the production header pattern: right-anchored, the label
// unrolls leftward on hover/focus and the "+" spins.
function RollPlus({ label, onClick }) {
  return (
    <div className="relative shrink-0" style={{ width: 36, height: 36 }}>
      <button onClick={onClick} title={label} aria-label={label}
        className="group absolute right-0 top-0 h-9 inline-flex items-center rounded-full pl-2 pr-2 hover:pr-3.5 focus-visible:pr-3.5 font-semibold overflow-hidden transition-all duration-300 ease-out"
        style={{ background: '#fbbf24', color: '#2c1f14' }}>
        <Plus className="w-5 h-5 shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-[360deg] group-focus-visible:-rotate-[360deg]" strokeWidth={2.5} />
        <span className="overflow-hidden whitespace-nowrap text-sm max-w-0 opacity-0 ml-0 group-hover:max-w-[150px] group-hover:opacity-100 group-hover:ml-1.5 group-focus-visible:max-w-[150px] group-focus-visible:opacity-100 group-focus-visible:ml-1.5 transition-all duration-300 ease-out">
          {label}
        </span>
      </button>
    </div>
  )
}

export default function RecruiterApp({ firm, onExit, onSignOut, onWorkAs }) {
  const { t } = useLang()
  const F = firm
  const [view, setView] = useState('pipeline') // pipeline | pool | bullseye
  const [dossierRole, setDossierRole] = useState(null)
  const [addMode, setAddMode] = useState(null) // 'opening' | 'candidate'
  const [sendFor, setSendFor] = useState(null) // { candidate, role }
  const [focusRole, setFocusRole] = useState(null)

  const roleById = id => PIPELINE.find(r => r.id === id)
  const candForRole = roleId => POOL.filter(c => c.matches[roleId] != null).map(c => ({ ...c, score: c.matches[roleId] })).sort((a, b) => b.score - a.score)
  const bestForRole = roleId => Math.max(...POOL.map(c => c.matches[roleId] || 0))
  const bestForCand = c => Math.max(...Object.values(c.matches))
  const prepChip = p => p === 'ready' ? { label: t('Prep ready'), color: '#2563eb' } : p === 'sent' ? { label: t('Prep sent'), color: '#16a34a' } : null

  const NavBtn = ({ id, Icon, label, count }) => {
    const on = view === id
    return (
      <button onClick={() => { setView(id); setFocusRole(null) }}
        className="inline-flex items-center gap-2 whitespace-nowrap font-semibold transition-colors"
        style={{ padding: '8px 15px', borderRadius: 'var(--radius-md)', border: 'none', fontFamily: 'var(--font-body)', fontSize: 14, background: on ? '#fbbf24' : 'transparent', color: on ? '#2c1f14' : 'var(--text-header-muted)' }}>
        <Icon style={{ width: 15, height: 15 }} /> {label}
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: on ? 'rgba(44,31,20,0.15)' : 'var(--bg-header)', color: on ? '#2c1f14' : 'var(--text-header-muted)' }}>{count}</span>
      </button>
    )
  }

  const HubHeader = ({ title, sub, add, addLabel }) => (
    <div className="flex items-end justify-between flex-wrap" style={{ gap: 12, marginBottom: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</h1>
        <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{sub}</p>
      </div>
      {add && <RollPlus label={addLabel} onClick={add} />}
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Firm-branded header */}
      <header className="sticky top-0 z-40 flex items-center flex-wrap" style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '11px 26px', gap: 18 }}>
        <button onClick={onExit} title={t('Back to journeys')} className="flex items-center hover:opacity-90 transition-opacity" style={{ gap: 10, border: 'none', background: 'transparent', padding: 0 }}>
          <div className="cc-believe flex items-center justify-center" style={{ width: 33, height: 33, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>CC</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
        </button>
        {/* Firm co-brand lockup */}
        <div className="flex items-center" style={{ gap: 9, paddingLeft: 16, borderLeft: '1px solid var(--border-header)' }}>
          <span className="flex items-center justify-center" style={{ width: 28, height: 28, borderRadius: 7, background: F.logoBg, color: '#fff', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700 }}>{F.logo}</span>
          <div style={{ lineHeight: 1.15 }}>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#fef9ec', whiteSpace: 'nowrap' }}>{F.name}</div>
            <div className="flex items-center" style={{ gap: 5, fontFamily: 'var(--font-body)', fontSize: 10.5, color: 'var(--text-header-muted)' }}>✨ {F.plan} · {F.seats} {t('seats')}</div>
          </div>
        </div>
        <nav className="flex ml-auto overflow-x-auto no-scrollbar" style={{ gap: 4, padding: 3, borderRadius: 'var(--radius-lg)', background: 'var(--bg-header-nav)' }}>
          <NavBtn id="pipeline" Icon={Briefcase} label={t('Pipeline')} count={PIPELINE.length} />
          <NavBtn id="pool" Icon={Users} label={t('Talent Pool')} count={POOL.length} />
          <NavBtn id="bullseye" Icon={Compass} label={t('Bullseye')} count={POOL.length * PIPELINE.length} />
        </nav>
        <button onClick={onSignOut} title={t('Sign out of the workspace')} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity" style={{ border: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-header-muted)' }}>
          <LogOut style={{ width: 14, height: 14 }} />
        </button>
      </header>

      <div className="mx-auto" style={{ maxWidth: 1180, padding: '26px 30px 70px' }}>

        {/* ── PIPELINE ── */}
        {view === 'pipeline' && (
          <div>
            <HubHeader title={t('The Pipeline')} sub={t('The openings in your book of business. Add a role, build its dossier, match your bench.')} add={() => setAddMode('opening')} addLabel={t('Add opening')} />
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
              {PIPELINE.map(r => {
                const cands = candForRole(r.id)
                const best = cands[0]
                const d = r.dossier
                const filled = ['hiringManager', 'endClient', 'intangibles'].filter(k => d[k]).length + (d.panel.length ? 1 : 0) + (d.roleModelUrl || d.roleModelNote ? 1 : 0)
                return (
                  <div key={r.id} className="flex flex-col" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', padding: 18, gap: 12 }}>
                    <div className="flex items-start" style={{ gap: 12 }}>
                      <RoleLogo r={r} size={44} radius={11} />
                      <div className="flex-1 min-w-0">
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{r.jobTitle}</div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{r.client} · {r.location}</div>
                      </div>
                      <span className="shrink-0" style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, color: stageColor(r.stage), background: `color-mix(in srgb, ${stageColor(r.stage)} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${stageColor(r.stage)} 35%, transparent)` }}>{t(r.stage)}</span>
                    </div>
                    <div className="flex" style={{ gap: 16, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>
                      <span className="inline-flex items-center" style={{ gap: 5 }}><Calendar style={{ width: 13, height: 13 }} /> {r.openFor.replace('days', t('days'))}</span>
                      <span className="inline-flex items-center" style={{ gap: 5 }}>💼 {r.fee}</span>
                      <span className="inline-flex items-center" style={{ gap: 5 }}><Users style={{ width: 13, height: 13 }} /> {cands.length} {t('matched')}</span>
                    </div>
                    {best && (
                      <div className="flex items-center" style={{ gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)' }}>
                        <CandAvatar c={best} size={28} />
                        <span className="flex-1 min-w-0 truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-tint)' }}>{t('Top of bench:')} <strong>{best.name}</strong></span>
                        <ScorePill s={best.score} />
                      </div>
                    )}
                    <div className="flex" style={{ gap: 8, marginTop: 'auto' }}>
                      <Btn onClick={() => setDossierRole(r.id)} style={{ flex: 1 }}>
                        <FileText style={{ width: 15, height: 15 }} /> {t('Dossier')} {filled > 0 && <span style={{ fontSize: 10, fontWeight: 700, color: '#16a34a' }}>✓</span>}
                      </Btn>
                      <Btn primary onClick={() => { setView('bullseye'); setFocusRole(r.id) }} style={{ flex: 1 }}>
                        <Compass style={{ width: 15, height: 15 }} /> {t('Match bench')}
                      </Btn>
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
            <HubHeader title={t('The Talent Pool')} sub={t('The candidates you represent. Send each one a Career Coach prep package, powered by {firm}.', { firm: F.name })} add={() => setAddMode('candidate')} addLabel={t('Add candidate')} />
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {POOL.map(c => {
                const best = bestForCand(c)
                const bestRole = roleById(Object.keys(c.matches).find(k => c.matches[k] === best))
                const chip = prepChip(c.prep)
                return (
                  <div key={c.id} className="flex flex-col" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', padding: 18, gap: 12 }}>
                    <div className="flex items-center" style={{ gap: 12 }}>
                      <CandAvatar c={c} size={46} />
                      <div className="flex-1 min-w-0">
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{c.name}</div>
                        <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{c.title}</div>
                      </div>
                      {chip && <span className="shrink-0" style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99, color: chip.color, background: `color-mix(in srgb, ${chip.color} 13%, transparent)`, border: `1px solid color-mix(in srgb, ${chip.color} 32%, transparent)` }}>{chip.label}</span>}
                    </div>
                    <div className="flex" style={{ gap: 16, fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>
                      <span className="inline-flex items-center" style={{ gap: 5 }}><MapPin style={{ width: 13, height: 13 }} /> {c.location}</span>
                      <span>{Object.keys(c.matches).length} {t('roles matched')}</span>
                    </div>
                    <div className="flex items-center" style={{ gap: 9, padding: '9px 11px', borderRadius: 'var(--radius-md)', background: 'var(--surface-input)', border: '1px solid var(--border-input)' }}>
                      <ScorePill s={best} />
                      <span className="flex-1 min-w-0 truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{t('best fit:')} {bestRole ? bestRole.jobTitle : '—'}</span>
                    </div>
                    <div className="flex" style={{ gap: 8, marginTop: 'auto' }}>
                      <Btn onClick={() => onWorkAs && onWorkAs(c.name)} style={{ flex: 1 }}><User style={{ width: 15, height: 15 }} /> {t('Work as')}</Btn>
                      <Btn primary onClick={() => setSendFor({ candidate: c, role: bestRole })} style={{ flex: 1 }}><Send style={{ width: 14, height: 14 }} /> {t('Send prep')}</Btn>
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
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>{t('The Bullseye')}</h1>
              <p style={{ margin: '2px 0 0', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{t('Every candidate against every opening. Click a role to focus its ranked bench and Role Model.')}</p>
            </div>

            {/* Matrix */}
            <div className="overflow-x-auto" style={{ border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', background: 'var(--surface-card)' }}>
              <div className="grid" style={{ gridTemplateColumns: `220px repeat(${PIPELINE.length}, minmax(120px, 1fr))`, minWidth: 'fit-content' }}>
                <div className="sticky left-0 z-[2]" style={{ background: 'var(--surface-input)', borderBottom: '1px solid var(--border-card)', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>{t('Candidate ╲ Role')}</div>
                {PIPELINE.map(r => (
                  <button key={r.id} onClick={() => setFocusRole(focusRole === r.id ? null : r.id)}
                    className="flex flex-col items-center transition-colors"
                    style={{ borderBottom: '1px solid var(--border-card)', borderLeft: '1px solid var(--border-card)', borderTop: 'none', borderRight: 'none', padding: '10px 8px', gap: 5, background: focusRole === r.id ? 'var(--surface-tint)' : 'transparent' }}>
                    <RoleLogo r={r} size={28} radius={7} />
                    <span className="text-center" style={{ fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>{r.jobTitle}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--text-muted)' }}>{r.client}</span>
                  </button>
                ))}
                {POOL.map(c => (
                  <div key={c.id} className="contents">
                    <div className="sticky left-0 z-[1] flex items-center" style={{ background: 'var(--surface-card)', borderBottom: '1px solid var(--border-card)', padding: '10px 14px', gap: 9 }}>
                      <CandAvatar c={c} size={28} />
                      <div className="min-w-0">
                        <div className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                        <div className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-muted)' }}>{c.title}</div>
                      </div>
                    </div>
                    {PIPELINE.map(r => {
                      const s = c.matches[r.id]
                      const isBest = s != null && s === bestForRole(r.id)
                      return (
                        <div key={r.id} className="flex items-center justify-center" style={{ borderBottom: '1px solid var(--border-card)', borderLeft: '1px solid var(--border-card)', padding: '10px 8px', background: focusRole === r.id ? 'color-mix(in srgb, var(--surface-tint) 60%, transparent)' : 'transparent' }}>
                          {s == null ? (
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)', opacity: 0.4 }}>—</span>
                          ) : (
                            <ScorePill s={s} best={isBest} />
                          )}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Role focus — ranked bench + Role Model */}
            {focusRole && (() => {
              const r = roleById(focusRole)
              const cands = candForRole(r.id)
              return (
                <div className="overflow-hidden" style={{ marginTop: 22, background: 'var(--surface-card)', border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)' }}>
                  <div className="flex items-center" style={{ gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--border-card)' }}>
                    <RoleLogo r={r} size={40} radius={10} />
                    <div className="flex-1 min-w-0">
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>{r.jobTitle}</div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)' }}>{r.client} · {t('ranked bench')}</div>
                    </div>
                    <Btn onClick={() => setDossierRole(r.id)}><FileText style={{ width: 15, height: 15 }} /> {t('Open dossier')}</Btn>
                  </div>
                  <div className="grid sm:grid-cols-[1.5fr_1fr]">
                    <div style={{ padding: '8px 0' }}>
                      {cands.map((c, i) => (
                        <div key={c.id} className="flex items-center" style={{ gap: 12, padding: '10px 20px' }}>
                          <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-muted)', width: 18 }}>{i + 1}</span>
                          <CandAvatar c={c} size={32} />
                          <div className="flex-1 min-w-0">
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                            <div style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{c.title}</div>
                          </div>
                          <ScorePill s={c.score} />
                          <Btn ghost onClick={() => setSendFor({ candidate: c, role: r })}><Send style={{ width: 14, height: 14 }} /> {t('Send')}</Btn>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderLeft: '1px solid var(--border-card)', padding: '16px 20px', background: 'var(--surface-input)' }}>
                      <div className="flex items-center" style={{ gap: 7, marginBottom: 10 }}>
                        <Compass style={{ width: 16, height: 16, color: 'var(--accent)' }} />
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: 19, color: 'var(--text-primary)' }}>{t('Role Model')}</span>
                      </div>
                      {r.dossier.roleModelUrl || r.dossier.roleModelNote ? (
                        <div className="flex flex-col" style={{ gap: 10 }}>
                          {r.dossier.roleModelUrl && (
                            <a href={r.dossier.roleModelUrl} target="_blank" rel="noreferrer" className="inline-flex items-center hover:opacity-80" style={{ gap: 6, fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, color: '#0a66c2', textDecoration: 'none' }}><Linkedin style={{ width: 15, height: 15 }} /> {t('Who’s in the seat today')}</a>
                          )}
                          {r.dossier.roleModelNote && <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)' }}>{r.dossier.roleModelNote}</p>}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 15, color: 'var(--text-muted)' }}>{t('No role model set — add one in the dossier so candidates know who to study.')}</p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        )}
      </div>

      {dossierRole && <RecruiterDossier role={roleById(dossierRole)} onClose={() => setDossierRole(null)} onSend={() => { const r = roleById(dossierRole); setDossierRole(null); setSendFor({ candidate: candForRole(r.id)[0] || null, role: r }) }} />}
      {sendFor && <RecruiterSend firm={F} candidate={sendFor.candidate} role={sendFor.role} onClose={() => setSendFor(null)} />}
      {addMode && <RecruiterAdd mode={addMode} onClose={() => setAddMode(null)} onDone={matched => { setAddMode(null); if (matched) { setView('bullseye'); setFocusRole(null) } }} />}
    </div>
  )
}
