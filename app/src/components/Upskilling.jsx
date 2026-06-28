import { useState, useEffect, useMemo } from 'react'
import { TrendingUp, Sprout, ArrowLeft, RefreshCw, Sparkles, Loader2 } from 'lucide-react'
import { chat, upskillTopicSystemPrompt } from '../lib/api.js'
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

const topicKey = (id, title) => `upskill_topic_${id}_${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`

// Lowest-matching items (score ≤3) are the areas worth working on. Deduped by
// title, biggest gap first — these become the notes on the focus board.
function gapsOf(analysis) {
  const all = [
    ...(analysis.responsibilities || []),
    ...(analysis.requiredQualifications || []),
    ...(analysis.preferredQualifications || []),
  ]
  const seen = new Set()
  return all
    .map(i => ({ title: i.title, description: i.description, score: i.userMatchScore ?? i.matchScore }))
    .filter(i => i.title && i.score != null && i.score <= 3)
    .filter(i => { const k = i.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .sort((a, b) => a.score - b.score)
}

// Severity drives both the note's color and its size — bigger = more to cover.
function severityMeta(score) {
  if (score <= 1) return { color: '#dc2626', label: 'Foundational', size: 'clamp(30px, 5.2vw, 44px)' }
  if (score === 2) return { color: '#d97706', label: 'Developing', size: 'clamp(25px, 4.2vw, 34px)' }
  return { color: '#2563eb', label: 'Almost there', size: 'clamp(21px, 3.4vw, 28px)' }
}

// Deterministic, hand-pinned tilt so the board reads as placed, not generated.
function tilt(title) {
  const h = title.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  return ((h % 5) - 2) * 0.8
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

// One gap area, opened off the board into a focused, self-paced plan.
function TopicPlan({ analysis, topic, band, canCall, onBack }) {
  const { t } = useLang()
  const sev = severityMeta(topic.score)
  const [plan, setPlan] = useState(() => { try { return localStorage.getItem(topicKey(analysis.id, topic.title)) || '' } catch { return '' } })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function generate() {
    setLoading(true); setError(''); setPlan('')
    try {
      const text = await chat({
        messages: [{ role: 'user', content: `Give me a focused, self-paced plan to grow in: ${topic.title}.` }],
        systemPrompt: upskillTopicSystemPrompt(analysis, topic, band),
        onChunk: chunk => setPlan(chunk),
        maxTokens: 900,
      })
      try { localStorage.setItem(topicKey(analysis.id, topic.title), text) } catch {}
    } catch (err) { setError(err.message) } finally { setLoading(false) }
  }

  useEffect(() => {
    if (!plan && canCall) generate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.title])

  return (
    <div style={{ animation: 'cloudIn .35s ease both' }}>
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold mb-4 hover:opacity-80 transition-opacity" style={{ color: 'var(--text-secondary)' }}>
        <ArrowLeft className="w-3.5 h-3.5" /> {t('All focus areas')}
      </button>

      {/* Opened note — the title in its severity color, like the card you lifted. */}
      <div className="rounded-xl overflow-hidden mb-5" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}>
        <div style={{ height: 6, background: sev.color }} />
        <div className="p-5 pb-4">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ color: sev.color, background: `color-mix(in srgb, ${sev.color} 13%, transparent)` }}>
              {t(sev.label)}
            </span>
            <span className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <span key={n} className="rounded-full" style={{ width: 5, height: 5, background: n <= topic.score ? sev.color : 'var(--track)' }} />
              ))}
            </span>
          </div>
          <h2 style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 32, lineHeight: 1.05, color: 'var(--text-primary)' }}>{topic.title}</h2>
        </div>
      </div>

      {!canCall ? (
        <p className="text-sm text-center py-10" style={{ color: 'var(--text-secondary)' }}>{t('Sign in or use the free tier to generate your plan.')}</p>
      ) : loading && !plan ? (
        <div className="flex flex-col items-center gap-2 py-12" style={{ color: 'var(--text-secondary)' }}>
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: sev.color }} />
          <span className="text-sm">{t('Putting together your plan…')}</span>
        </div>
      ) : error ? (
        <div className="text-center py-10">
          <p className="text-sm" style={{ color: '#dc2626' }}>{error}</p>
          <button onClick={generate} className="mt-3 text-xs inline-flex items-center gap-1.5 hover:opacity-80" style={{ color: sev.color }}>
            <Sparkles className="w-3.5 h-3.5" /> {t('Try again')}
          </button>
        </div>
      ) : (
        <div className="rounded-xl p-6 sm:p-7" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}>
          <PlanDoc text={plan} accent={sev.color} streaming={loading} />
          {plan && !loading && (
            <button onClick={generate} className="mt-5 inline-flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity" style={{ color: 'var(--text-muted)' }}>
              <RefreshCw className="w-3.5 h-3.5" /> {t('Regenerate')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function Upskilling({ analysis, onClose, onOpenSettings }) {
  const { t } = useLang()
  const { hasKey } = useSettings()
  const band = scoreBand(analysis.metadata?.overallScore)
  const growth = band === 'growth'
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL
  const gaps = useMemo(() => gapsOf(analysis), [analysis])
  const [selected, setSelected] = useState(null)

  useEffect(() => { setSelected(null) }, [analysis.id])

  const Icon = growth ? TrendingUp : Sprout
  const accent = growth ? '#16a34a' : 'var(--accent)'
  const headline = growth ? t('A stretch worth making.') : t('Your way in.')
  const coachLine = growth
    ? t('You’re close. A few areas stand between you and this role — pick one and start closing the distance.')
    : t('Every strong hire grew into the job. Here’s where to put your energy — one area at a time, on your own clock.')

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Slim band-colored masthead — role + match, no AI block. */}
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, ${accent} 16%, transparent)`, color: accent }}>
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{growth ? t('Growth Opportunity') : t('Upskilling')}</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{analysis.metadata?.jobTitle} · {analysis.metadata?.overallScore}% {t('match')}</p>
          </div>
        </div>

        {selected ? (
          <TopicPlan analysis={analysis} topic={selected} band={band} canCall={canCall} onBack={() => setSelected(null)} />
        ) : (
          <>
            {/* Directive — a quiet eyebrow + handwritten headline + one coach line. */}
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] mb-1.5" style={{ color: 'var(--text-muted)' }}>{t('Where to spend your time')}</p>
            <h1 style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 'clamp(34px, 6vw, 46px)', lineHeight: 1, color: accent, margin: '0 0 8px' }}>{headline}</h1>
            <p className="text-sm leading-relaxed mb-7" style={{ color: 'var(--text-secondary)', maxWidth: 520 }}>{coachLine}</p>

            {gaps.length === 0 ? (
              <div className="rounded-xl px-6 py-12 text-center" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
                <p style={{ fontFamily: 'Caveat, cursive', fontSize: 26, color: accent }}>{t('Nothing left to close here.')}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{t('You’re ready — spend your prep telling your strongest stories.')}</p>
              </div>
            ) : (
              <>
                {/* The focus board — gap areas as hand-pinned notes, sized by gap. */}
                <div className="rounded-2xl px-5 py-9 sm:px-8 sm:py-11" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}>
                  <div className="flex flex-wrap items-center justify-center" style={{ gap: '14px 26px', rowGap: 22 }}>
                    {gaps.map((g, i) => {
                      const sev = severityMeta(g.score)
                      return (
                        <button
                          key={g.title}
                          onClick={() => setSelected(g)}
                          title={t('Open a self-paced plan for this area')}
                          className="cloud-term group relative transition-transform"
                          style={{
                            fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: sev.size, lineHeight: 1,
                            color: sev.color, transform: `rotate(${tilt(g.title)}deg)`,
                            animation: 'cloudIn .45s ease both', animationDelay: `${i * 55}ms`,
                          }}
                        >
                          {g.title}
                          <span className="cloud-underline" style={{ background: sev.color }} />
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Legend — make the encoding legible, and the invitation explicit. */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-3 px-1">
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {t('Bigger = more ground to cover.')} <span style={{ color: 'var(--text-secondary)' }}>{t('Tap any area for a plan you can do on your own time.')}</span>
                  </p>
                  <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {[['#dc2626', t('Foundational')], ['#d97706', t('Developing')], ['#2563eb', t('Almost there')]].map(([c, label]) => (
                      <span key={label} className="inline-flex items-center gap-1">
                        <span className="rounded-full" style={{ width: 7, height: 7, background: c }} /> {label}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
