import { useState } from 'react'
import { FileText, Globe, Users, Sparkles } from 'lucide-react'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { useSettings } from '../settings.jsx'
import { getProvider } from '../lib/providers/index.js'
import { useLang } from '../i18n.jsx'
import { track } from '../lib/analytics.js'
import ResumeBuilder from './ResumeBuilder.jsx'
import WebsiteBuilder from './WebsiteBuilder.jsx'
import RecruiterMode from './RecruiterMode.jsx'

// The Pro tab gathers the premium tools (Résumé Builder, Website Builder,
// Recruiter Mode) in one place so the Free tier stays a clean full cycle.
// The paywall can later be rebuilt on this tab alone (see proAction in App.jsx).
const PRO_TOOLS = [
  {
    id: 'resume',
    label: 'Resume Builder',
    blurb: 'Generate a tailored, ATS-ready résumé from this analysis — download as a selectable-text PDF.',
    icon: FileText,
    grad: 'from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500',
    accent: '#f59e0b',
    needsKey: true,
  },
  {
    id: 'website',
    label: 'Website Builder',
    blurb: 'Spin up a personal portfolio site that positions you for this role.',
    icon: Globe,
    grad: 'from-teal-700 to-emerald-600 hover:from-teal-600 hover:to-emerald-500',
    accent: '#10b981',
    needsKey: true,
  },
  {
    id: 'recruiter',
    label: 'Recruiter Mode',
    blurb: 'Work on behalf of a candidate across your saved analyses — built for recruiters and coaches.',
    icon: Users,
    grad: 'from-blue-800 to-blue-600 hover:from-blue-700 hover:to-blue-500',
    accent: '#3b82f6',
    needsKey: false,
  },
]

export default function ProView({ analysis, onOpenSettings, proAction, analyses = [], onRecruiterPick, hideRecruiter = false }) {
  const { t } = useLang()
  const { provider, hasKey } = useSettings()
  const [panel, setPanel] = useState(null) // null | 'resume' | 'website' | 'recruiter'
  const gate = proAction || ((fn) => fn())
  // Candidates never see Recruiter Mode (it's the recruiter-only paid tier).
  const tools = hideRecruiter ? PRO_TOOLS.filter(tool => tool.id !== 'recruiter') : PRO_TOOLS

  // Can we reach a backend at all? (dev OAuth, the user's own key, or the free trial)
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL

  function open(tool) {
    if (tool.needsKey && !canCall) return
    track('builder_opened', { tool: tool.id })
    gate(() => setPanel(tool.id))
  }

  return (
    <div className="flex h-[calc(100vh-57px)]">
      {/* Sidebar */}
      <aside
        className="w-72 flex flex-col overflow-hidden shrink-0"
        style={{ background: 'var(--bg-card)', borderRight: '1px solid var(--border-card)' }}
      >
        <div className="p-4" style={{ borderBottom: '1px solid var(--border-card)' }}>
          <h2 className="text-sm font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
            <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} /> {t('Pro Tools')}
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{analysis.metadata.jobTitle} {t('at')} {analysis.metadata.company}</p>
        </div>

        {/* Model status — full key management lives in Settings */}
        {IS_LOCAL ? (
          <div className="p-3" style={{ borderBottom: '1px solid var(--border-card)' }}>
            <span className="text-xs text-emerald-500">✓ Claude Code OAuth</span>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{t('Using your Claude Code session')}</p>
          </div>
        ) : (
          <button onClick={onOpenSettings} className="w-full text-left p-3 transition-colors hover:opacity-80" style={{ borderBottom: '1px solid var(--border-card)' }}>
            {hasKey ? (
              <span className="text-xs text-emerald-500">{t('Using {provider} · your key', { provider: getProvider(provider).label })}</span>
            ) : (
              <span className="text-xs" style={{ color: 'var(--accent-hover)' }}>{t('✦ Free tier active')}</span>
            )}
            <span className="block text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{t('Tap to change provider or key')}</span>
          </button>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {tools.map(tool => {
            const Icon = tool.icon
            const disabled = tool.needsKey && !canCall
            const selected = panel === tool.id
            return (
              <button
                key={tool.id}
                onClick={() => open(tool)}
                disabled={disabled}
                className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2.5"
                style={selected
                  ? { background: 'var(--bg-tint)', border: '1px solid var(--accent)', color: 'var(--text-primary)' }
                  : { background: 'var(--bg-input)', border: '1px solid var(--border-card)', color: 'var(--text-primary)' }}
              >
                <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${tool.accent}22`, color: tool.accent }}>
                  <Icon className="w-4 h-4" />
                </span>
                {t(tool.label)}
              </button>
            )
          })}
        </div>
      </aside>

      {/* Main panel */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {panel === 'resume' ? (
          <ResumeBuilder analysis={analysis} onClose={() => setPanel(null)} onOpenSettings={onOpenSettings} />
        ) : panel === 'website' ? (
          <WebsiteBuilder analysis={analysis} onClose={() => setPanel(null)} onOpenSettings={onOpenSettings} />
        ) : panel === 'recruiter' ? (
          <RecruiterMode analyses={analyses} onClose={() => setPanel(null)} onPick={(id, candidate) => { setPanel(null); onRecruiterPick?.(id, candidate) }} />
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-6 py-12">
              <div className="text-center mb-10">
                <h2 style={{ fontFamily: 'Caveat, cursive', fontSize: '34px', fontWeight: 700, letterSpacing: '0.02em', color: 'var(--text-primary)' }}>
                  {t('Pro Tools')}
                </h2>
                <p className="text-sm mt-2 max-w-md mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {t('Premium tools to take your application further. Pick one to get started.')}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {tools.map(tool => {
                  const Icon = tool.icon
                  const disabled = tool.needsKey && !canCall
                  return (
                    <button
                      key={tool.id}
                      onClick={() => open(tool)}
                      disabled={disabled}
                      className="text-left p-5 rounded-2xl disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:-translate-y-0.5"
                      style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', boxShadow: '0 2px 10px rgba(0,0,0,0.08)' }}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${tool.accent}22`, color: tool.accent }}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{t(tool.label)}</h3>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{t(tool.blurb)}</p>
                    </button>
                  )
                })}
              </div>

              {!canCall && (
                <p className="text-center text-xs mt-8" style={{ color: 'var(--text-muted)' }}>
                  {t('Résumé and Website builders need a model connection — ')}
                  <button onClick={onOpenSettings} className="underline" style={{ color: 'var(--accent)' }}>{t('add your API key')}</button>.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
