import { useState, useMemo } from 'react'
import { Building2, Calendar, MapPin, Search, ExternalLink, GraduationCap, TrendingUp, ChevronRight, ArrowRight, FileText, X, BadgeCheck, Download } from 'lucide-react'
import AssessmentCard from './AssessmentCard.jsx'
import ScoreGauge from './ScoreGauge.jsx'
import { getScoreConfig } from './ScoreBadge.jsx'
import { SampleBanner, SampleStamp } from './SampleWatermark.jsx'
import { scoreBand } from './Upskilling.jsx'
import { downloadResume } from '../lib/resumeDownload.js'
import { useLang } from '../i18n.jsx'

// Recruiter-friendly verdict derived from the overall score.
function getVerdict(score) {
  if (score >= 85) return { label: 'Exceptional fit', bg: '#dcfce7', fg: '#166534', border: '#86efac' }
  if (score >= 70) return { label: 'Strong fit', bg: '#dbeafe', fg: '#1e40af', border: '#93c5fd' }
  if (score >= 50) return { label: 'Partial fit', bg: '#fef3c7', fg: '#92400e', border: '#fcd34d' }
  return { label: 'Limited fit', bg: '#fee2e2', fg: '#991b1b', border: '#fca5a5' }
}

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'responsibility', label: 'Responsibilities' },
  { id: 'requiredQualification', label: 'Required' },
  { id: 'preferredQualification', label: 'Preferred' },
]

const SCORE_FILTERS = [
  { id: 'all', label: 'All Scores' },
  { id: '5', label: 'Exceptional' },
  { id: '4', label: 'Strong' },
  { id: '3', label: 'Partial' },
  { id: '1,2', label: 'Gaps' },
]

function StatBar({ label, items }) {
  const { t } = useLang()
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  items.forEach(item => {
    const s = item.userMatchScore ?? item.matchScore
    counts[s] = (counts[s] || 0) + 1
  })
  const total = items.length
  return (
    <div className="space-y-1">
      <div className="flex justify-between mb-1" style={{ color: 'var(--text-secondary)' }}>
        <span className="text-xs font-medium">{t(label)}</span>
        <span className="text-xs">{total} {t('items')}</span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden gap-px" style={{ background: 'var(--track)' }}>
        {[5, 4, 3, 2, 1].map(s => {
          const pct = total > 0 ? (counts[s] / total) * 100 : 0
          if (pct === 0) return null
          const cfg = getScoreConfig(s)
          return <div key={s} style={{ width: `${pct}%` }} className={`${cfg.dot} transition-all`} title={`${t(cfg.label)}: ${counts[s]}`} />
        })}
      </div>
    </div>
  )
}

export default function AnalysisView({ analysis, onUpdate, isSample, onStartNew, onUpskill, onPrep }) {
  const { t } = useLang()
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [scoreFilter, setScoreFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showJD, setShowJD] = useState(false)

  // Defensive defaults — a partial/malformed analysis (e.g. a JD that produced
  // an incomplete result) must never crash the whole app with a missing array.
  const {
    metadata = {},
    responsibilities = [],
    requiredQualifications = [],
    preferredQualifications = [],
  } = analysis || {}

  const allItems = useMemo(() => [
    ...responsibilities.map(i => ({ ...i, _category: 'responsibility' })),
    ...requiredQualifications.map(i => ({ ...i, _category: 'requiredQualification' })),
    ...preferredQualifications.map(i => ({ ...i, _category: 'preferredQualification' })),
  ], [responsibilities, requiredQualifications, preferredQualifications])

  const filtered = useMemo(() => allItems.filter(item => {
    if (categoryFilter !== 'all' && item._category !== categoryFilter) return false
    if (scoreFilter !== 'all') {
      const scores = scoreFilter.split(',').map(Number)
      const s = item.userMatchScore ?? item.matchScore
      if (!scores.includes(s)) return false
    }
    if (search) {
      const q = search.toLowerCase()
      if (!item.title.toLowerCase().includes(q) && !item.description?.toLowerCase().includes(q)) return false
    }
    return true
  }), [allItems, categoryFilter, scoreFilter, search])

  function handleItemUpdate(updatedItem) {
    const category = updatedItem._category
    const key = category === 'responsibility' ? 'responsibilities'
      : category === 'requiredQualification' ? 'requiredQualifications'
      : 'preferredQualifications'
    onUpdate({ ...analysis, [key]: analysis[key].map(i => i.id === updatedItem.id ? { ...updatedItem } : i) })
  }

  const overallScore = useMemo(() => {
    const scores = allItems.map(i => i.userMatchScore ?? i.matchScore)
    return Math.round((scores.reduce((a, b) => a + b, 0) / (scores.length * 5)) * 100)
  }, [allItems])

  const verdict = getVerdict(overallScore)

  const paperCard = {
    backgroundColor: 'var(--bg-card)',
    boxShadow: '0 2px 10px rgba(0,0,0,0.10), 0 1px 3px rgba(0,0,0,0.06)',
    borderRadius: '4px',
    border: '1px solid var(--border-card)',
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">

      {isSample && <SampleBanner onStart={onStartNew} />}

      {/* Summary card */}
      <div style={paperCard} className="p-6 relative overflow-hidden" data-tour="summary">
        {isSample && <SampleStamp />}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-8 relative">
          {/* Left column: the score ring, with the interview handoff right under
              it — moving on reads as the natural next step from the score. */}
          {/* The single-line button is the column's widest element; everything
              else centers on it, so the CTA never wraps in either language. */}
          {/* On sm+ the column stretches to the card's full height and spreads
              gauge → tagline → CTA, so it balances the taller right column
              instead of clumping at the top with dead space below. */}
          <div className="shrink-0 flex flex-col items-center gap-3 text-center sm:self-stretch sm:justify-between">
            <div data-tour="gauge"><ScoreGauge score={overallScore} /></div>
            {onPrep && (
              <>
                {/* Capped to the CTA's width so long translations (PT-BR) wrap
                    instead of stretching the whole score column sideways. */}
                <span className="sm:flex-1 sm:flex sm:items-center sm:justify-center" style={{ fontFamily: 'Caveat, cursive', fontSize: '17px', color: 'var(--text-secondary)', lineHeight: 1.3, textWrap: 'balance', maxWidth: 230, textAlign: 'center' }}>
                  {overallScore >= 85 ? t('strong fit — now get ready to win it')
                    : overallScore >= 70 ? t('solid fit — let’s get you interview-ready')
                    : t('close the gaps, then prep to impress')}
                </span>
                <button
                  onClick={onPrep}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:opacity-90 whitespace-nowrap"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  {t('Prep for this interview')} <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </>
            )}
          </div>

          <div className="flex-1 min-w-0 w-full text-center sm:text-left">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center justify-center sm:justify-start gap-3 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{metadata.jobTitle}</h1>
                  <span
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold"
                    style={{ background: verdict.bg, color: verdict.fg, border: `1px solid ${verdict.border}` }}
                  >
                    {t(verdict.label)}
                  </span>
                </div>
                <div className="flex items-center justify-center sm:justify-start gap-x-4 gap-y-1 mt-2 text-sm flex-wrap" style={{ color: 'var(--text-secondary)' }}>
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" />{metadata.company}</span>
                  {metadata.location && <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{metadata.location}</span>}
                  <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />{t('Analyzed')} {metadata.analysisDate}</span>
                </div>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {t('Candidate:')} <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{metadata.candidateName}</span>
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                {metadata.jobNumber && (
                  metadata.jobUrl ? (
                    <a
                      href={metadata.jobUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs inline-flex items-center gap-1 hover:underline transition-colors"
                      style={{ color: '#0369a1' }}
                      title={t('Open the original job posting')}
                    >
                      Job #{metadata.jobNumber} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Job #{metadata.jobNumber}</span>
                  )
                )}
                {!metadata.jobNumber && metadata.jobUrl && (
                  <a
                    href={metadata.jobUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs inline-flex items-center gap-1 hover:underline transition-colors"
                    style={{ color: '#0369a1' }}
                    title={t('Open the original job posting')}
                  >
                    <ExternalLink className="w-3 h-3" /> {t('View posting')}
                  </a>
                )}
                {/* JD arrived as a PDF (no link to point back to) — reopen the
                    captured text the same way a fetched posting offers its URL. */}
                {!metadata.jobUrl && analysis?.sourceJD && (
                  <button
                    onClick={() => setShowJD(true)}
                    className="text-xs inline-flex items-center gap-1 hover:underline transition-colors"
                    style={{ color: '#0369a1' }}
                    title={t('Reopen the job description you provided')}
                  >
                    <FileText className="w-3 h-3" /> {t('View job description')}
                  </button>
                )}
                {/* Once a résumé has been tailored for THIS role (via the builder's
                    re-run), offer it right here under the posting — the loop's
                    natural end point. */}
                {analysis?.tailoredResume?.data && (
                  <button
                    onClick={() => downloadResume(analysis.tailoredResume.data, {
                      layout: analysis.tailoredResume.layout || 'designed',
                      palette: analysis.tailoredResume.palette || 'blue',
                      length: 2,
                    })}
                    className="text-xs inline-flex items-center gap-1 font-semibold hover:underline transition-colors"
                    style={{ color: '#15803d' }}
                    title={t('Download the résumé you tailored for this role')}
                  >
                    <Download className="w-3 h-3" /> {t('Download tailored résumé')}
                  </button>
                )}
              </div>
            </div>

            {/* Calmer than a full amber fill: a left accent rule keeps the
                summary readable while letting the score ring + verdict lead. */}
            <p
              className="mt-4 text-sm leading-relaxed text-left pl-3.5"
              style={{ color: 'var(--text-secondary)', borderLeft: '3px solid var(--border-tint)' }}
            >
              {metadata.executiveSummary}
            </p>

            {/* Skill-fit band — the same space for every band so the summary
                reads consistently: expert gets its verdict here too, not silence. */}
            {onUpskill && (() => {
              // Band off the LIVE score (same number the gauge shows) — the
              // stored metadata score can drift after per-card adjustments.
              const band = scoreBand(overallScore)
              if (band === 'expert') {
                const accent = '#059669'
                return (
                  <div
                    className="mt-3 w-full flex items-center gap-2.5 text-left text-sm p-3 rounded-lg"
                    style={{ background: `${accent}14`, border: `1px solid ${accent}40`, color: accent }}
                  >
                    <BadgeCheck className="w-4 h-4 shrink-0" />
                    <span className="flex-1 font-medium">
                      {t('You’re an expert match for this role — no upskilling needed.')}
                    </span>
                  </div>
                )
              }
              const growth = band === 'growth'
              const accent = growth ? '#059669' : '#d97706'
              return (
                <button
                  onClick={onUpskill}
                  className="mt-3 w-full flex items-center gap-2.5 text-left text-sm p-3 rounded-lg transition-all hover:opacity-90"
                  style={{ background: `${accent}14`, border: `1px solid ${accent}40`, color: accent }}
                >
                  {growth ? <TrendingUp className="w-4 h-4 shrink-0" /> : <GraduationCap className="w-4 h-4 shrink-0" />}
                  <span className="flex-1 font-medium">
                    {growth
                      ? t('This is a growth opportunity — see how to grow into the role')
                      : t('Build an upskilling plan to get role-ready')}
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )
            })()}

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 text-left">
              <StatBar label="Responsibilities" items={responsibilities} />
              <StatBar label="Required Quals" items={requiredQualifications} />
              <StatBar label="Preferred Quals" items={preferredQualifications} />
            </div>
          </div>
        </div>
      </div>


      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap" data-tour="filters">
        {/* Category filter */}
        <div
          className="flex items-center gap-0.5 p-1 rounded-lg max-w-full overflow-x-auto no-scrollbar"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
        >
          {FILTER_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setCategoryFilter(tab.id)}
              className="px-3 py-1.5 rounded-md text-sm font-medium transition-all shrink-0 whitespace-nowrap"
              style={categoryFilter === tab.id
                ? { background: '#92400e', color: 'var(--bg-card)' }
                : { color: 'var(--text-secondary)' }
              }
            >
              {t(tab.label)}
            </button>
          ))}
        </div>

        {/* Score filter */}
        <div
          className="flex items-center gap-0.5 p-1 rounded-lg max-w-full overflow-x-auto no-scrollbar"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
        >
          {SCORE_FILTERS.map(f => (
            <button
              key={f.id}
              onClick={() => setScoreFilter(f.id)}
              className="px-3 py-1.5 rounded-md text-sm font-medium transition-all shrink-0 whitespace-nowrap"
              style={scoreFilter === f.id
                ? { background: 'var(--border-card)', color: 'var(--text-primary)' }
                : { color: 'var(--text-muted)' }
              }
            >
              {t(f.label)}
            </button>
          ))}
        </div>

        {/* Search */}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg flex-1 max-w-64"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
        >
          <Search className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('Search...')}
            className="bg-transparent text-sm focus:outline-none w-full"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <span className="text-sm ml-auto" style={{ color: 'var(--text-muted)', fontFamily: 'Caveat, cursive', fontSize: '16px' }}>
          {filtered.length} {t('items')}
        </span>
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <div
          className="text-center py-16 italic"
          style={{ fontFamily: 'Caveat, cursive', fontSize: '20px', color: 'var(--text-muted)' }}
        >
          {t('No items match your filters.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((item, idx) => (
            <AssessmentCard
              key={item.id}
              item={item}
              category={item._category}
              onUpdate={handleItemUpdate}
              dataTour={idx === 0 ? 'assessment-card' : undefined}
            />
          ))}
        </div>
      )}

      {/* Captured job description viewer — for JDs that came in as a PDF. */}
      {showJD && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: 'rgba(10,7,4,0.6)', backdropFilter: 'blur(2px)' }}
          onClick={() => setShowJD(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full flex flex-col overflow-hidden"
            style={{ maxWidth: 720, maxHeight: '85vh', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', boxShadow: '0 12px 40px rgba(0,0,0,0.35)' }}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 shrink-0" style={{ borderBottom: '1px solid var(--border-card)' }}>
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{t('Job description')}</h3>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {metadata.jdFileName || `${metadata.jobTitle || ''}${metadata.company ? ` · ${metadata.company}` : ''}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowJD(false)}
                aria-label={t('Close')}
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 hover:opacity-80"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-card)', color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              <pre className="whitespace-pre-wrap text-sm leading-relaxed" style={{ color: 'var(--text-secondary)', fontFamily: 'inherit' }}>
                {analysis.sourceJD}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
