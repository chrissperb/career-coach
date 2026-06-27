import { useState, useEffect, useMemo } from 'react'
import { GraduationCap, TrendingUp, RefreshCw, Sparkles, Target, Loader2, Sprout } from 'lucide-react'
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

// ── Light markdown → warm "coaching worksheet" rendering ──
function mdInline(s) {
  return String(s).split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**')
      ? <strong key={i} style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{p.slice(2, -2)}</strong>
      : p)
}
function PlanDoc({ text, accent, streaming }) {
  const lines = (text || '').replace(/\r/g, '').split('\n')
  const out = []; let i = 0, key = 0
  while (i < lines.length) {
    const line = lines[i]
    const h = line.match(/^(#{1,6})\s+(.*)/)
    if (h) {
      out.push(<h3 key={key++} style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: h[1].length <= 2 ? 23 : 19, color: accent, margin: '16px 0 6px', lineHeight: 1.15 }}>{mdInline(h[2])}</h3>)
      i++; continue
    }
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line)
      const items = []
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, '')); i++ }
      out.push(ordered
        ? <ol key={key++} className="list-decimal pl-5 my-2 space-y-1.5" style={{ color: 'var(--text-primary)' }}>{items.map((it, j) => <li key={j} className="leading-relaxed">{mdInline(it)}</li>)}</ol>
        : <ul key={key++} className="my-2 space-y-1.5" style={{ color: 'var(--text-primary)', listStyle: 'none', padding: 0 }}>{items.map((it, j) => (
            <li key={j} className="relative pl-5 leading-relaxed"><span className="absolute left-0 rounded-full" style={{ top: 9, width: 6, height: 6, background: accent }} />{mdInline(it)}</li>
          ))}</ul>)
      continue
    }
    if (line.trim() === '') { i++; continue }
    const para = [line]; i++
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6}\s|\s*([-*+]|\d+\.)\s)/.test(lines[i])) { para.push(lines[i]); i++ }
    out.push(<p key={key++} className="text-sm leading-relaxed my-2" style={{ color: 'var(--text-secondary)' }}>{mdInline(para.join(' '))}</p>)
  }
  return <div className={streaming ? 'typing-cursor' : ''}>{out}</div>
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

  const Icon = growth ? TrendingUp : Sprout
  const accent = growth ? '#16a34a' : 'var(--accent)'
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

  const dotColor = s => (s <= 1 ? '#dc2626' : s === 2 ? '#d97706' : '#2563eb')

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Hero — a warm coaching card with a band-colored spine. */}
        <div className="relative rounded-xl overflow-hidden mb-5" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}>
          <div className="absolute left-0 top-0 bottom-0" style={{ width: 5, background: accent }} />
          <div className="flex items-start justify-between gap-4 p-5 pl-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${accent} 16%, transparent)`, color: accent }}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h2 style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 30, lineHeight: 1.02, color: 'var(--text-primary)' }}>{title}</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {analysis.metadata?.jobTitle} · {analysis.metadata?.overallScore}% {t('match')}
                </p>
              </div>
            </div>
            {plan && !loading && (
              <button onClick={generate} title={t('Regenerate')} className="inline-flex items-center gap-1.5 text-xs hover:opacity-80 shrink-0" style={{ color: 'var(--text-secondary)' }}>
                <RefreshCw className="w-3.5 h-3.5" /> {t('Regenerate')}
              </button>
            )}
          </div>
        </div>

        {/* Coach's note — a handwritten aside, like a sticky on the desk. */}
        <div className="mb-6 pl-4" style={{ borderLeft: `3px solid ${accent}` }}>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{intro}</p>
          <p style={{ fontFamily: 'Caveat, cursive', fontSize: 17, color: accent, marginTop: 4 }}>— {t('your coach')}</p>
        </div>

        {/* What we're working on — post-it style focus chips. */}
        {gaps.length > 0 && (
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Target className="w-3.5 h-3.5" /> {t('What we’re working on')}
            </p>
            <div className="flex flex-wrap gap-2">
              {gaps.map((g, i) => (
                <span key={i} className="text-xs px-2.5 py-1 rounded-md inline-flex items-center gap-1.5" style={{ background: 'var(--surface-tint)', border: '1px solid var(--border-tint)', color: 'var(--text-tint)' }}>
                  <span className="rounded-full shrink-0" style={{ width: 6, height: 6, background: dotColor(g.score) }} />
                  {g.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* The plan — rendered as a warm worksheet, not an AI text dump. */}
        {!canCall ? (
          <div className="text-center py-12">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t('Sign in or use the free tier to generate your plan.')}</p>
          </div>
        ) : loading && !plan ? (
          <div className="flex flex-col items-center gap-2 py-12" style={{ color: 'var(--text-secondary)' }}>
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: accent }} />
            <span className="text-sm">{t('Mapping out your plan…')}</span>
          </div>
        ) : error ? (
          <div className="text-center py-10">
            <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
            <button onClick={generate} className="mt-3 text-xs inline-flex items-center gap-1.5 hover:opacity-80" style={{ color: accent }}>
              <Sparkles className="w-3.5 h-3.5" /> {t('Try again')}
            </button>
          </div>
        ) : (
          <div className="rounded-xl p-6 sm:p-7" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}>
            <PlanDoc text={plan} accent={accent} streaming={loading} />
          </div>
        )}
      </div>
    </div>
  )
}
