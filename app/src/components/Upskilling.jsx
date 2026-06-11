import { useState, useEffect, useMemo } from 'react'
import { GraduationCap, TrendingUp, RefreshCw, Sparkles, Target, Loader2 } from 'lucide-react'
import { chat, upskillingSystemPrompt } from '../lib/api.js'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'

// Score → band. <70 grow-into ("upskilling"), 70-84 stretch ("growth"), 85+ expert.
export function scoreBand(score) {
  const s = Number(score) || 0
  if (s >= 85) return 'expert'
  if (s >= 70) return 'growth'
  return 'upskilling'
}

const planKey = id => `upskill_plan_${id}`

// Lowest-matching items are the gap/growth areas worth working on.
function gapsOf(analysis) {
  const all = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
  return all
    .map(i => ({ title: i.title, score: i.userMatchScore ?? i.matchScore }))
    .filter(i => i.score != null && i.score <= 3)
    .sort((a, b) => a.score - b.score)
}

export default function Upskilling({ analysis, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const band = scoreBand(analysis.metadata?.overallScore)
  const growth = band === 'growth'
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL
  const gaps = useMemo(() => gapsOf(analysis), [analysis])

  const [plan, setPlan] = useState(() => { try { return localStorage.getItem(planKey(analysis.id)) || '' } catch { return '' } })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const Icon = growth ? TrendingUp : GraduationCap
  const accent = growth ? '#10b981' : '#f59e0b'
  const title = growth ? t('Growth Opportunity') : t('Upskilling Plan')
  const intro = growth
    ? t('You already bring a lot to this role — it’s a stretch worth pursuing. Here’s how to close the remaining gaps and frame your experience with confidence.')
    : t('This is a role to grow into. Here’s a focused, achievable path to build the missing skills and get role-ready.')

  useEffect(() => {
    setPlan(() => { try { return localStorage.getItem(planKey(analysis.id)) || '' } catch { return '' } })
    setError('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis.id])

  useEffect(() => {
    if (!plan && canCall) generate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis.id])

  async function generate() {
    setLoading(true); setError(''); setPlan('')
    try {
      const text = await chat({
        messages: [{ role: 'user', content: 'Create my upskilling plan based on the gap areas.' }],
        systemPrompt: upskillingSystemPrompt(analysis, band),
        onChunk: chunk => setPlan(chunk),
        maxTokens: 2048,
      })
      try { localStorage.setItem(planKey(analysis.id), text) } catch {}
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${accent}22`, color: accent }}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-slate-100 text-xl font-semibold leading-tight">{title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {analysis.metadata?.jobTitle} · {analysis.metadata?.overallScore}% {t('match')}
              </p>
            </div>
          </div>
          {plan && !loading && (
            <button onClick={generate} title={t('Regenerate')} className="text-slate-400 hover:text-slate-100 inline-flex items-center gap-1.5 text-xs">
              <RefreshCw className="w-3.5 h-3.5" /> {t('Regenerate')}
            </button>
          )}
        </div>

        {/* Framing intro */}
        <p className="text-sm text-slate-300 leading-relaxed mb-5 p-3 rounded-lg" style={{ background: `${accent}14`, border: `1px solid ${accent}33` }}>
          {intro}
        </p>

        {/* Gap areas at a glance */}
        {gaps.length > 0 && (
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" /> {t('Focus areas')}
            </p>
            <div className="flex flex-wrap gap-2">
              {gaps.map((g, i) => (
                <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-surface-800 border border-slate-700/60 text-slate-300">
                  {g.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* AI plan */}
        {!canCall ? (
          <div className="text-center py-10">
            <p className="text-sm text-slate-400">{t('Add your API key in the sidebar to generate your plan.')}</p>
            <button onClick={onOpenSettings} className="mt-2 text-xs text-indigo-400 hover:text-indigo-300">{t('Open Settings')}</button>
          </div>
        ) : loading && !plan ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm py-8 justify-center">
            <Loader2 className="w-5 h-5 animate-spin" /> {t('Building your plan…')}
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-sm text-rose-300/80">{error}</p>
            <button onClick={generate} className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> {t('Try again')}
            </button>
          </div>
        ) : (
          <div className={`prose-chat whitespace-pre-wrap text-sm text-slate-200 leading-relaxed ${loading ? 'typing-cursor' : ''}`}>
            {plan}
          </div>
        )}
      </div>
    </div>
  )
}
