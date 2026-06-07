import { useState, useMemo } from 'react'
import { X, Briefcase, ChevronRight, Users } from 'lucide-react'
import { useLang } from '../i18n.jsx'

const initials = n => (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

function scoreOf(a) {
  const items = [...(a.responsibilities || []), ...(a.requiredQualifications || []), ...(a.preferredQualifications || [])]
  if (!items.length) return a.metadata?.overallScore || 0
  return Math.round(items.reduce((s, i) => s + (i.userMatchScore ?? i.matchScore), 0) / (items.length * 5) * 100)
}
const scoreColor = s => s >= 85 ? '#16a34a' : s >= 70 ? '#2563eb' : s >= 50 ? '#d97706' : '#dc2626'

function JobTile({ a, onPick, t }) {
  const s = scoreOf(a)
  return (
    <button onClick={() => onPick(a.id, a.metadata?.candidateName)}
      className="shrink-0 w-56 text-left rounded-xl overflow-hidden border transition-all hover:scale-[1.03]"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border-card)' }}>
      <div className="h-20 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, var(--bg-header), var(--bg-header-nav))' }}>
        <Briefcase className="w-7 h-7" style={{ color: '#d4a56a' }} />
      </div>
      <div className="p-3">
        <div className="text-sm font-semibold leading-tight line-clamp-2" style={{ color: 'var(--text-primary)' }}>{a.metadata?.jobTitle}</div>
        <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{a.metadata?.company}</div>
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{a.metadata?.candidateName}</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: scoreColor(s) }}>{s}%</span>
        </div>
      </div>
    </button>
  )
}

export default function RecruiterMode({ analyses, onPick, onClose }) {
  const { t } = useLang()
  const [candidate, setCandidate] = useState(null)

  const candidates = useMemo(() => {
    const m = new Map()
    for (const a of analyses) {
      const name = a.metadata?.candidateName || 'Candidate'
      if (!m.has(name)) m.set(name, [])
      m.get(name).push(a)
    }
    return [...m.entries()].map(([name, list]) => ({
      name, count: list.length, best: Math.max(...list.map(scoreOf)),
    }))
  }, [analyses])

  const shown = candidate ? analyses.filter(a => (a.metadata?.candidateName || 'Candidate') === candidate) : analyses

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
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          {t('Pick a candidate to work on their behalf, then choose a role to open their analysis, interview prep, and résumé tools.')}
        </p>

        {/* Candidate rolodex */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>{t('Candidates')}</h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            <button onClick={() => setCandidate(null)} className="shrink-0 px-4 py-3 rounded-xl text-sm font-medium"
              style={!candidate ? { background: '#1e3a8a', color: '#fff' } : { background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-card)' }}>{t('All')}</button>
            {candidates.map(c => {
              const active = candidate === c.name
              return (
                <button key={c.name} onClick={() => setCandidate(c.name)}
                  className="shrink-0 w-40 text-left rounded-xl p-3 transition-all hover:scale-[1.03]"
                  style={{ background: active ? '#1e3a8a' : 'var(--bg-card)', color: active ? '#fff' : 'var(--text-primary)', border: '1px solid var(--border-card)' }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white mb-2" style={{ background: 'linear-gradient(135deg,#6366f1,#0ea5e9)' }}>{initials(c.name)}</div>
                  <div className="text-sm font-semibold truncate">{c.name}</div>
                  <div className="text-[11px] mt-0.5" style={{ opacity: 0.8 }}>{c.count} {c.count === 1 ? t('role') : t('roles')} · {t('best')} {c.best}%</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Jobs — Netflix-style row */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
            {candidate ? t('Roles for {name}', { name: candidate }) : t('All roles')}
          </h3>
          {shown.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{t('No analyses yet — create some in + New Analysis.')}</p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {shown.map(a => <JobTile key={a.id} a={a} onPick={onPick} t={t} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
