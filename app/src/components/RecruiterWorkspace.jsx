import { useState, useMemo } from 'react'
import { Briefcase, ChevronDown, Check, Plus, ArrowRight, FileText, Users } from 'lucide-react'
import { overallScore } from '../lib/score.js'
import { useLang } from '../i18n.jsx'

// Recruiter workspace — persona 3's own sticky space. Mirrors the candidate
// shell: a top-right picker (here it switches client roles) + the selected
// role's candidate pipeline ranked by fit.
// Recreates design_handoff_navigation_revamp/prototype/RecruiterApp.jsx, driven
// by the recruiter's real analyses (grouped into roles).

function ring(s) { return s >= 90 ? 'var(--data-green)' : s >= 70 ? 'var(--data-blue)' : s >= 50 ? 'var(--data-amber)' : 'var(--data-red)' }
function statusFor(s) {
  if (s >= 85) return { label: 'Top match', color: 'var(--data-green)' }
  if (s >= 70) return { label: 'Strong', color: 'var(--data-blue)' }
  if (s >= 50) return { label: 'Maybe', color: 'var(--data-amber)' }
  return { label: 'Stretch', color: 'var(--data-red)' }
}
const LOGO_BG = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#dc2626', '#0891b2']
function initials(s) { return (s || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() }

function Logo({ label, idx, size = 30, radius = 8 }) {
  return (
    <span className="flex items-center justify-center shrink-0" style={{ width: size, height: size, borderRadius: radius, background: LOGO_BG[idx % LOGO_BG.length], color: '#fff', fontFamily: 'var(--font-body)', fontSize: size * 0.4, fontWeight: 700 }}>
      {initials(label)}
    </span>
  )
}

export default function RecruiterWorkspace({ analyses = [], onExit, onWorkAs }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)

  // Group analyses into roles (by job title + company); candidates = the
  // analyses under that role.
  const roles = useMemo(() => {
    const byRole = new Map()
    analyses.forEach(a => {
      const role = a.metadata?.jobTitle || t('Untitled role')
      const company = a.metadata?.company || ''
      const key = `${role}@@${company}`
      if (!byRole.has(key)) byRole.set(key, { id: key, role, company, candidates: [] })
      byRole.get(key).candidates.push({
        id: a.id,
        name: a.metadata?.candidateName || t('Candidate'),
        score: overallScore(a) ?? 0,
      })
    })
    return [...byRole.values()]
  }, [analyses, t])

  const [roleId, setRoleId] = useState(roles[0]?.id)
  const role = roles.find(r => r.id === roleId) || roles[0]
  const ranked = role ? [...role.candidates].sort((a, b) => b.score - a.score) : []

  return (
    <div className="min-h-screen">
      {/* Header — recruiter shell with a top-right role picker. */}
      <header className="sticky top-0 z-40 flex items-center gap-5" style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)', padding: '11px 26px' }}>
        <div className="flex items-center gap-2.5">
          <button onClick={onExit} title={t('Back to journeys')} className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <div className="cc-believe flex items-center justify-center" style={{ width: 33, height: 33, borderRadius: 'var(--radius-sm)', background: '#fbbf24', color: '#2c1f14', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>CC</div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#fef9ec', letterSpacing: '.03em', whiteSpace: 'nowrap' }}>Career Coach</span>
          </button>
          <span className="uppercase" style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.05em', padding: '2px 6px', borderRadius: 4, background: '#fbbf24', color: '#2c1f14', marginLeft: 4 }}>{t('Recruiter')}</span>
        </div>

        {role && (
          <div className="ml-auto relative">
            <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2.5 hover:opacity-90"
              style={{ borderRadius: 'var(--radius-md)', padding: '6px 10px', width: 'min(420px,38vw)', minWidth: 240, background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)' }}>
              <Logo label={role.company || role.role} idx={0} />
              <span className="flex flex-col min-w-0 text-left flex-1" style={{ lineHeight: 1.2 }}>
                <span className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: '#fef9ec' }}>{role.role}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--text-header-muted)' }}>{role.company} · {role.candidates.length} {t('candidates')}</span>
              </span>
              <ChevronDown style={{ width: 16, height: 16, color: 'var(--text-header-muted)' }} />
            </button>
            {open && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                <div className="absolute right-0 z-50" style={{ marginTop: 6, width: 420, maxWidth: '90vw', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-raised)', padding: 6, background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
                  {roles.map((c, i) => (
                    <button key={c.id} onClick={() => { setRoleId(c.id); setOpen(false) }} className="w-full flex items-center gap-3 text-left hover:opacity-90"
                      style={{ padding: '8px 10px', borderRadius: 'var(--radius-md)', background: c.id === roleId ? 'var(--surface-tint)' : 'transparent' }}>
                      <Logo label={c.company || c.role} idx={i} size={36} radius={9} />
                      <span className="flex flex-col min-w-0 flex-1">
                        <span className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{c.role}</span>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, color: 'var(--text-muted)' }}>{c.company} · {c.candidates.length} {t('candidates')}</span>
                      </span>
                      {c.id === roleId && <Check style={{ width: 16, height: 16, color: 'var(--data-green)' }} />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </header>

      {/* Role context + pipeline */}
      <div className="mx-auto" style={{ maxWidth: 1100, padding: '24px 30px 60px' }}>
        {role ? (
          <>
            <div className="flex items-center gap-3 flex-wrap" style={{ marginBottom: 22 }}>
              <span className="flex items-center justify-center" style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'color-mix(in srgb, var(--data-blue) 14%, transparent)', color: 'var(--data-blue)' }}><Briefcase style={{ width: 22, height: 22 }} /></span>
              <div>
                <h1 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{role.role}</h1>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-secondary)', marginTop: 1 }}>{role.company} · {role.candidates.length} {t('candidates')}</div>
              </div>
              <div className="ml-auto flex gap-2">
                <button className="inline-flex items-center gap-1.5 text-sm font-semibold rounded-lg px-3 py-2 transition-all hover:opacity-90" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                  <FileText className="w-4 h-4" /> {t('Interview kit')}
                </button>
              </div>
            </div>

            <div style={{ border: '1px solid var(--border-card)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: 'var(--surface-card)' }}>
              <div className="grid items-center" style={{ gridTemplateColumns: '40px 1fr 140px 130px 120px', gap: 12, padding: '11px 18px', borderBottom: '1px solid var(--border-card)', background: 'var(--surface-input)', fontFamily: 'var(--font-body)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                <span>#</span><span>{t('Candidate')}</span><span>{t('Match')}</span><span>{t('Status')}</span><span></span>
              </div>
              {ranked.map((c, i) => {
                const st = statusFor(c.score)
                return (
                  <div key={c.id} className="grid items-center" style={{ gridTemplateColumns: '40px 1fr 140px 130px 120px', gap: 12, padding: '13px 18px', borderBottom: i < ranked.length - 1 ? '1px solid var(--border-card)' : 'none' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--text-muted)' }}>{i + 1}</span>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="flex items-center justify-center shrink-0" style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: 'var(--text-tint)' }}>{initials(c.name)}</span>
                      <span className="truncate" style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span style={{ width: 44, height: 6, borderRadius: 99, background: 'var(--track)', overflow: 'hidden' }}><span className="block h-full" style={{ width: c.score + '%', background: ring(c.score) }} /></span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{c.score}%</span>
                    </span>
                    <span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ background: `color-mix(in srgb, ${st.color} 14%, transparent)`, color: st.color, border: `1px solid color-mix(in srgb, ${st.color} 35%, transparent)` }}>{t(st.label)}</span>
                    </span>
                    <button onClick={() => onWorkAs?.(c.id, c.name)} className="justify-self-start inline-flex items-center gap-1.5 hover:opacity-90" style={{ padding: '6px 11px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-card)', background: 'var(--surface-input)', fontFamily: 'var(--font-body)', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {t('Work as')} <ArrowRight style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div className="text-center" style={{ padding: '80px 0' }}>
            <Users className="mx-auto" style={{ width: 40, height: 40, color: 'var(--text-muted)' }} />
            <p style={{ marginTop: 14, fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--text-secondary)' }}>{t('No roles yet')}</p>
            <p style={{ marginTop: 4, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-muted)' }}>{t('Add a candidate analysis to start building your pipeline.')}</p>
          </div>
        )}

        <button onClick={onExit} className="inline-flex items-center gap-1.5 hover:opacity-80" style={{ marginTop: 22, background: 'transparent', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>
          <ArrowRight style={{ width: 14, height: 14, transform: 'rotate(180deg)' }} /> {t('Back to journey select')}
        </button>
      </div>
    </div>
  )
}
