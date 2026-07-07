import { useState, useEffect, useMemo, useRef } from 'react'
import { TrendingUp, Sprout, Award, ArrowLeft, RefreshCw, Sparkles, Loader2 } from 'lucide-react'
import { chat, upskillTopicSystemPrompt } from '../lib/api.js'
import { overallScore as liveScore } from '../lib/score.js'
import { IS_LOCAL, TRIAL_URL } from '../config.js'
import { useSettings } from '../settings.jsx'
import { useLang } from '../i18n.jsx'

// Score → band. <80 grow-into ("upskilling"), 80-89 stretch ("growth"), 90+ expert.
export function scoreBand(score) {
  const s = Number(score) || 0
  if (s >= 90) return 'expert'
  if (s >= 80) return 'growth'
  return 'upskilling'
}

const topicKey = (id, title) => `upskill_topic_${id}_${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`

// The three severity tiers — color = urgency. The horizontal order is the journey:
// foundational (most to learn) on the left → almost there on the right.
const TIERS = [
  { key: 1, color: '#dc2626', label: 'Foundational' },
  { key: 2, color: '#d97706', label: 'Developing' },
  { key: 3, color: '#2563eb', label: 'Almost there' },
]
const tierKey = s => (s <= 1 ? 1 : s === 2 ? 2 : 3)
const meta = score => TIERS.find(tr => tr.key === tierKey(score)) || TIERS[0]
// Size encodes how central an area is to the role (must-have > duty > nice-to-have).
const weightSize = w => (w >= 3 ? 'clamp(26px, 4.6vw, 35px)' : w === 2 ? 'clamp(23px, 3.9vw, 30px)' : 'clamp(20px, 3.3vw, 26px)')

// Lowest-matching items (score ≤3) are the areas worth working on. Deduped by
// title; tagged with a weight from their source bucket so the cloud can size them.
function gapsOf(analysis) {
  const buckets = [
    ['requiredQualifications', 3],
    ['responsibilities', 2],
    ['preferredQualifications', 1],
  ]
  const seen = new Set(); const out = []
  for (const [bucket, weight] of buckets) {
    for (const i of (analysis[bucket] || [])) {
      const score = i.userMatchScore ?? i.matchScore
      if (!i.title || score == null || score > 3) continue
      const k = i.title.toLowerCase(); if (seen.has(k)) continue; seen.add(k)
      out.push({ title: i.title, description: i.description, score, weight })
    }
  }
  return out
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

// The focus board — swipe across severity tiers; each tier's topics are a cloud.
function FocusBoard({ gaps, onPick, t }) {
  const tiers = useMemo(() => TIERS
    .map(tr => ({ ...tr, topics: gaps.filter(g => tierKey(g.score) === tr.key).sort((a, b) => b.weight - a.weight) }))
    .filter(tr => tr.topics.length), [gaps])
  const [idx, setIdx] = useState(0)
  const [dir, setDir] = useState(1)
  const startX = useRef(null)

  const go = ni => {
    const c = Math.max(0, Math.min(tiers.length - 1, ni))
    setDir(c >= idx ? 1 : -1); setIdx(c)
  }

  useEffect(() => {
    const onKey = e => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowRight') go(idx + 1)
      else if (e.key === 'ArrowLeft') go(idx - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, tiers.length])

  if (!tiers.length) return null
  const safeIdx = Math.min(idx, tiers.length - 1)
  const tier = tiers[safeIdx]

  return (
    <div>
      {/* Tier selector — segmented control above the board. */}
      <div className="flex items-center gap-2 mb-2.5 px-0.5 overflow-x-auto no-scrollbar" role="tablist" aria-label={t('Focus tiers')}>
        {tiers.map((tr, i) => {
          const active = i === safeIdx
          return (
            <button
              key={tr.key} role="tab" aria-selected={active} onClick={() => go(i)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={active
                ? { color: tr.color, background: `color-mix(in srgb, ${tr.color} 13%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tr.color} 38%, transparent)` }
                : { color: 'var(--text-muted)', background: 'transparent' }}
            >
              <span className="rounded-full" style={{ width: 7, height: 7, background: tr.color, opacity: active ? 1 : 0.45 }} />
              {t(tr.label)} <span style={{ opacity: 0.55 }}>{tr.topics.length}</span>
            </button>
          )
        })}
      </div>

      {/* Board — a post-it whose full-width top strip carries the active tier color. */}
      <div
        className="rounded-2xl overflow-hidden touch-pan-y"
        style={{ background: `color-mix(in srgb, ${tier.color} 5%, var(--surface-card))`, border: '1px solid var(--border-card)', boxShadow: 'var(--shadow-card)' }}
        onPointerDown={e => { startX.current = e.clientX }}
        onPointerUp={e => {
          if (startX.current == null) return
          const dx = e.clientX - startX.current; startX.current = null
          if (dx < -45) go(idx + 1); else if (dx > 45) go(idx - 1)
        }}
        onPointerLeave={() => { startX.current = null }}
      >
        <div style={{ height: 6, background: tier.color, transition: 'background .3s ease' }} />
        <div className="px-5 py-10 sm:px-8 sm:py-12">
          <div key={safeIdx} className={dir >= 0 ? 'tier-slide-r' : 'tier-slide-l'}>
            <div className="flex flex-wrap items-center justify-center" style={{ gap: '12px 24px', rowGap: 20 }}>
              {tier.topics.map((g, i) => (
                <button
                  key={g.title} onClick={() => onPick(g)} title={t('Open a self-paced plan for this area')}
                  className="cloud-term group relative transition-transform"
                  style={{
                    fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: weightSize(g.weight), lineHeight: 1,
                    color: tier.color, transform: `rotate(${tilt(g.title)}deg)`,
                    animation: 'cloudIn .4s ease both', animationDelay: `${i * 45}ms`,
                  }}
                >
                  {g.title}
                  <span className="cloud-underline" style={{ background: tier.color }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend / navigation hint. */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 px-1">
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {t('Bigger = more central to the role.')} <span style={{ color: 'var(--text-secondary)' }}>{t('Tap any area for a self-paced plan.')}</span>
        </p>
        {tiers.length > 1 && (
          <p className="text-[11px] flex items-center gap-1.5 shrink-0" style={{ color: 'var(--text-muted)' }}>
            {t('Swipe or use ← → between tiers')}
          </p>
        )}
      </div>
    </div>
  )
}

// One gap area, opened off the board into a focused, self-paced plan.
function TopicPlan({ analysis, topic, band, canCall, onBack }) {
  const { t } = useLang()
  const sev = meta(topic.score)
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

      {/* Opened note — the title in its tier color, like the card you lifted. */}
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
  // Band and masthead % off the LIVE score (same number the Job Match gauge
  // shows) — the stored metadata score can drift after per-card adjustments.
  const live = liveScore(analysis) ?? Math.round(Number(analysis.metadata?.overallScore) || 0)
  const band = scoreBand(live)
  const growth = band === 'growth'
  const expert = band === 'expert'
  const canCall = IS_LOCAL || hasKey || !!TRIAL_URL
  const gaps = useMemo(() => gapsOf(analysis), [analysis])
  const [selected, setSelected] = useState(null)

  useEffect(() => { setSelected(null) }, [analysis.id])

  const Icon = expert ? Award : growth ? TrendingUp : Sprout
  const accent = expert ? '#059669' : growth ? '#16a34a' : 'var(--accent)'
  const headline = expert ? t('Already there.') : growth ? t('A stretch worth making.') : t('Your way in.')
  const coachLine = expert
    ? t('Your score puts you in expert territory — the work now is telling the story, not closing gaps.')
    : growth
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
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{expert ? t('Expert') : growth ? t('Growth Opportunity') : t('Upskilling')}</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{analysis.metadata?.jobTitle} · {live}% {t('match')}</p>
          </div>
        </div>

        {selected ? (
          <TopicPlan analysis={analysis} topic={selected} band={band} canCall={canCall} onBack={() => setSelected(null)} />
        ) : (
          <>
            {/* Directive — a quiet eyebrow + handwritten headline + one coach line. */}
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] mb-1.5" style={{ color: 'var(--text-muted)' }}>{expert ? t('Where you stand') : t('Where to spend your time')}</p>
            <h1 style={{ fontFamily: 'Caveat, cursive', fontWeight: 700, fontSize: 'clamp(34px, 6vw, 46px)', lineHeight: 1, color: accent, margin: '0 0 8px' }}>{headline}</h1>
            <p className="text-sm leading-relaxed mb-7" style={{ color: 'var(--text-secondary)', maxWidth: 520 }}>{coachLine}</p>

            {expert ? (
              <div className="rounded-xl px-6 py-12 text-center" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
                <p style={{ fontFamily: 'Caveat, cursive', fontSize: 26, color: accent }}>{t('You’re an expert match for this role — no upskilling needed.')}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{t('At {score}% match, you’re already where this role needs you to be — spend your prep telling your strongest stories.', { score: live })}</p>
              </div>
            ) : gaps.length === 0 ? (
              <div className="rounded-xl px-6 py-12 text-center" style={{ background: 'var(--surface-card)', border: '1px solid var(--border-card)' }}>
                <p style={{ fontFamily: 'Caveat, cursive', fontSize: 26, color: accent }}>{t('Nothing left to close here.')}</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{t('You’re ready — spend your prep telling your strongest stories.')}</p>
              </div>
            ) : (
              <FocusBoard gaps={gaps} onPick={setSelected} t={t} />
            )}
          </>
        )}
      </div>
    </div>
  )
}
