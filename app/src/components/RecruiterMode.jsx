import { useState, useMemo } from 'react'
import { X, Briefcase, Users, ChevronRight } from 'lucide-react'
import CompanyLogo from './CompanyLogo.jsx'
import { useLang } from '../i18n.jsx'

const initials = n => (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

function scoreOf(a) {
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  if (!items.length) return a.metadata?.overallScore || 0
  return Math.round(items.reduce((s, i) => s + (i.userMatchScore ?? i.matchScore), 0) / (items.length * 5) * 100)
}
const scoreColor = s => s >= 85 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'
const roleKey = a => `${(a.metadata?.jobTitle || '').trim().toLowerCase()}::${(a.metadata?.company || '').trim().toLowerCase()}`

function Score({ s }) {
  return <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white shrink-0" style={{ background: scoreColor(s) }}>{s}%</span>
}

// An application shown as a job card (logo + role) — used when browsing a candidate.
function JobTile({ a, onPick }) {
  return (
    <button onClick={() => onPick(a.id, a.metadata?.candidateName)}
      className="shrink-0 w-56 text-left rounded-xl overflow-hidden border transition-all hover:scale-[1.03]"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border-card)' }}>
      <div className="h-20 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, var(--bg-header), var(--bg-header-nav))' }}>
        <CompanyLogo company={a.metadata?.company} siteUrl={a.metadata?.jobUrl} size={44} radius={11} />
      </div>
      <div className="p-3">
        <div className="text-sm font-semibold leading-tight line-clamp-2" style={{ color: 'var(--text-primary)' }}>{a.metadata?.jobTitle}</div>
        <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{a.metadata?.company}</div>
        <div className="flex items-center justify-between mt-2 gap-2">
          <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{a.metadata?.candidateName}</span>
          <Score s={scoreOf(a)} />
        </div>
      </div>
    </button>
  )
}

// An application shown as a person card — used when browsing a role's applicants.
function PersonTile({ a, onPick }) {
  return (
    <button onClick={() => onPick(a.id, a.metadata?.candidateName)}
      className="shrink-0 w-56 text-left rounded-xl p-3 border transition-all hover:scale-[1.03]"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border-card)' }}>
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0" style={{ background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}>{initials(a.metadata?.candidateName)}</div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{a.metadata?.candidateName}</div>
          <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{a.metadata?.jobTitle}</div>
        </div>
        <Score s={scoreOf(a)} />
      </div>
    </button>
  )
}

export default function RecruiterMode({ analyses, onPick, onClose }) {
  const { t } = useLang()
  const [pivot, setPivot] = useState('candidate') // 'candidate' | 'role'
  const [selected, setSelected] = useState(null)   // candidate name or role key

  const candidates = useMemo(() => {
    const m = new Map()
    for (const a of analyses) {
      const name = a.metadata?.candidateName || 'Candidate'
      if (!m.has(name)) m.set(name, [])
      m.get(name).push(a)
    }
    return [...m.entries()].map(([name, list]) => ({ id: name, name, list, count: list.length, best: Math.max(...list.map(scoreOf)) }))
  }, [analyses])

  const roles = useMemo(() => {
    const m = new Map()
    for (const a of analyses) {
      const k = roleKey(a)
      if (!m.has(k)) m.set(k, { id: k, jobTitle: a.metadata?.jobTitle, company: a.metadata?.company, list: [] })
      m.get(k).list.push(a)
    }
    return [...m.values()].map(r => ({ ...r, count: r.list.length, best: Math.max(...r.list.map(scoreOf)) }))
  }, [analyses])

  const byCandidate = pivot === 'candidate'
  const entities = byCandidate ? candidates : roles
  const selectedEntity = entities.find(e => e.id === selected) || null
  const apps = selectedEntity ? selectedEntity.list : analyses

  function switchPivot(p) { setPivot(p); setSelected(null) }

  const Toggle = ({ id, icon: Icon, children }) => {
    const active = pivot === id
    return (
      <button onClick={() => switchPivot(id)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors"
        style={active ? { background: '#1e3a8a', color: '#fff' } : { color: 'var(--text-secondary)' }}>
        <Icon className="w-3.5 h-3.5" /> {children}
      </button>
    )
  }

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden" style={{ background: 'var(--bg-page)' }}>
      <div className="flex items-center justify-between px-5 py-3 shrink-0" style={{ borderBottom: '1px solid var(--border-card)' }}>
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5" style={{ color: '#1e3a8a' }} />
          <span className="font-bold" style={{ fontFamily: 'Caveat, cursive', fontSize: '22px', color: 'var(--text-primary)' }}>{t('Recruiter Mode')}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded" style={{ background: '#fbbf24', color: '#2c1f14' }}>Pro</span>
        </div>
        <button onClick={onClose} aria-label={t('Close')} className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}><X className="w-4 h-4" /></button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Pivot toggle */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center rounded-lg p-0.5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)' }}>
            <Toggle id="candidate" icon={Users}>{t('By candidate')}</Toggle>
            <Toggle id="role" icon={Briefcase}>{t('By role')}</Toggle>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {byCandidate
              ? t('Pick a candidate to see every role they applied to.')
              : t('Pick a role to see everyone who applied.')}
          </p>
        </div>

        {/* Master rolodex — candidates or roles */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
            {byCandidate ? t('Candidates') : t('Roles')}
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            <button onClick={() => setSelected(null)} className="shrink-0 px-4 py-3 rounded-xl text-sm font-medium self-stretch"
              style={!selected ? { background: '#1e3a8a', color: '#fff' } : { background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-card)' }}>{t('All')}</button>

            {byCandidate
              ? candidates.map(c => {
                  const active = selected === c.id
                  return (
                    <button key={c.id} onClick={() => setSelected(c.id)}
                      className="shrink-0 w-44 text-left rounded-xl p-3 transition-all hover:scale-[1.03]"
                      style={{ background: active ? '#1e3a8a' : 'var(--bg-card)', color: active ? '#fff' : 'var(--text-primary)', border: '1px solid var(--border-card)' }}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white mb-2" style={{ background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}>{initials(c.name)}</div>
                      <div className="text-sm font-semibold truncate">{c.name}</div>
                      <div className="text-[11px] mt-0.5" style={{ opacity: 0.8 }}>{c.count} {c.count === 1 ? t('role') : t('roles')} · {t('best')} {c.best}%</div>
                    </button>
                  )
                })
              : roles.map(r => {
                  const active = selected === r.id
                  return (
                    <button key={r.id} onClick={() => setSelected(r.id)}
                      className="shrink-0 w-52 text-left rounded-xl p-3 transition-all hover:scale-[1.03]"
                      style={{ background: active ? '#1e3a8a' : 'var(--bg-card)', color: active ? '#fff' : 'var(--text-primary)', border: '1px solid var(--border-card)' }}>
                      <div className="flex items-center gap-2 mb-2">
                        <CompanyLogo company={r.company} siteUrl={r.list?.[0]?.metadata?.jobUrl} size={34} radius={9} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate leading-tight">{r.jobTitle}</div>
                          <div className="text-[11px] truncate" style={{ opacity: 0.8 }}>{r.company}</div>
                        </div>
                      </div>
                      <div className="text-[11px]" style={{ opacity: 0.8 }}>{r.count} {r.count === 1 ? t('applicant') : t('applicants')} · {t('best')} {r.best}%</div>
                    </button>
                  )
                })}
          </div>
        </div>

        {/* Detail — applications under the selection */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
            {byCandidate
              ? (selectedEntity ? t('Roles for {name}', { name: selectedEntity.name }) : t('All roles'))
              : (selectedEntity ? t('Applicants for {name}', { name: selectedEntity.jobTitle }) : t('All applicants'))}
          </h3>
          {apps.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{t('No analyses yet — create some in + New Analysis.')}</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {apps.map(a => byCandidate
                ? <JobTile key={a.id} a={a} onPick={onPick} />
                : <PersonTile key={a.id} a={a} onPick={onPick} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
