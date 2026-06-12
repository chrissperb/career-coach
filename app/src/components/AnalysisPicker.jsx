import { useState } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import CompanyLogo from './CompanyLogo.jsx'
import { useLang } from '../i18n.jsx'

function abbreviate(t = '', max = 42) {
  const s = (t || '').trim()
  if (s.length <= max) return s
  return s.slice(0, max - 1).replace(/\s+\S*$/, '').trim() + '…'
}

// Logo + job title (primary) with the candidate · company underneath — a richer
// replacement for the native <select> so the switcher reads at a glance.
export default function AnalysisPicker({ analyses, activeId, onSelect }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const active = analyses.find(a => a.id === activeId) || analyses[0]
  if (!active) return null

  const m = active.metadata || {}

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title={t('Switch analysis')}
        className="flex items-center gap-2.5 rounded-lg pl-2 pr-2.5 py-1.5 transition-colors hover:opacity-90"
        style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', width: 'min(420px, 38vw)', minWidth: '240px' }}
      >
        <CompanyLogo company={m.company} siteUrl={m.jobUrl} size={30} />
        <span className="flex flex-col min-w-0 text-left leading-tight flex-1">
          <span className="text-sm font-semibold truncate" style={{ color: '#fef9ec' }}>{abbreviate(m.jobTitle, 46)}</span>
          <span className="text-[11px] truncate" style={{ color: 'var(--text-header-muted)' }}>
            {m.candidateName}{m.company ? ` · ${m.company}` : ''}
          </span>
        </span>
        <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--text-header-muted)' }} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 mt-1.5 w-[420px] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-xl shadow-2xl z-50 p-1.5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)' }}
          >
            {analyses.map(a => {
              const am = a.metadata || {}
              const isActive = a.id === active.id
              return (
                <button
                  key={a.id}
                  onClick={() => { onSelect(a.id); setOpen(false) }}
                  className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  style={isActive ? { background: 'var(--bg-tint)' } : undefined}
                >
                  <CompanyLogo company={am.company} siteUrl={am.jobUrl} size={36} radius={9} />
                  <span className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{abbreviate(am.jobTitle, 40)}</span>
                    <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {am.candidateName}{am.company ? ` · ${am.company}` : ''}
                    </span>
                  </span>
                  {isActive && <Check className="w-4 h-4 shrink-0" style={{ color: '#16a34a' }} />}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
