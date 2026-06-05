import { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, Check, BookOpen, Lightbulb } from 'lucide-react'
import ScoreBadge, { ScoreDots, getScoreConfig } from './ScoreBadge.jsx'
import { useLang } from '../i18n.jsx'

// Post-it color themes per category
const CARD_THEMES = {
  responsibility: {
    bg: '#fefce8',
    strip: '#fbbf24',
    divider: '#fde68a',
    inkLight: '#92400e',
    inkMed: '#78350f',
    notesLine: 'rgba(180,130,0,0.15)',
    label: 'Responsibility',
  },
  requiredQualification: {
    bg: '#fdf4ff',
    strip: '#c084fc',
    divider: '#e9d5ff',
    inkLight: '#6b21a8',
    inkMed: '#581c87',
    notesLine: 'rgba(140,80,200,0.12)',
    label: 'Required',
  },
  preferredQualification: {
    bg: '#f0fdf4',
    strip: '#4ade80',
    divider: '#bbf7d0',
    inkLight: '#14532d',
    inkMed: '#166534',
    notesLine: 'rgba(30,140,80,0.12)',
    label: 'Preferred',
  },
}

// Deterministic subtle tilt per card so the board looks hand-placed
function cardRotation(id) {
  const hash = id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return ((hash % 7) - 3) * 0.28
}

export default function AssessmentCard({ item, category, onUpdate, dataTour }) {
  const { t } = useLang()
  const [expanded, setExpanded] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [notes, setNotes] = useState(item.notes || '')
  const [notesSaved, setNotesSaved] = useState(false)

  const theme = CARD_THEMES[category] || CARD_THEMES.responsibility
  const displayScore = item.userMatchScore ?? item.matchScore
  const cfg = getScoreConfig(displayScore)
  const rotation = cardRotation(item.id)

  function copyText(text, id) {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  function saveNotes() {
    onUpdate({ ...item, notes })
    setNotesSaved(true)
    setTimeout(() => setNotesSaved(false), 2000)
  }

  function handleScoreChange(newScore) {
    onUpdate({ ...item, userMatchScore: newScore })
  }

  const notesLinesStyle = {
    backgroundImage: `repeating-linear-gradient(
      transparent,
      transparent 27px,
      ${theme.notesLine} 27px,
      ${theme.notesLine} 28px
    )`,
    lineHeight: '28px',
    paddingTop: '4px',
  }

  return (
    <div
      data-tour={dataTour}
      className="postit-card overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        transform: `rotate(${rotation}deg)`,
        boxShadow: '2px 5px 12px rgba(0,0,0,0.14), 0 1px 3px rgba(0,0,0,0.08)',
        borderRadius: '3px',
      }}
    >
      {/* Adhesive strip */}
      <div style={{ height: '7px', backgroundColor: theme.strip, opacity: 0.85 }} />

      {/* Clickable title row */}
      <div
        className="px-4 pt-3 pb-2 cursor-pointer"
        style={{ userSelect: 'none' }}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            {/* Category label — stamped ink look */}
            <span
              className="inline-block text-xs font-bold uppercase tracking-widest mb-1.5 opacity-60"
              style={{ color: theme.inkMed, letterSpacing: '0.1em' }}
            >
              {t(theme.label)}
            </span>
            <h3 className="text-sm font-bold leading-snug" style={{ color: theme.inkMed }}>
              {item.title}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
            <ScoreBadge score={displayScore} />
            {expanded
              ? <ChevronUp className="w-3.5 h-3.5 opacity-40" style={{ color: theme.inkMed }} />
              : <ChevronDown className="w-3.5 h-3.5 opacity-40" style={{ color: theme.inkMed }} />
            }
          </div>
        </div>
      </div>

      {/* Always-visible body — propagation stopped so interactions don't toggle expand */}
      <div className="px-4 pb-4 space-y-3" onClick={e => e.stopPropagation()}>

        {/* Score dots */}
        <div className="flex items-center gap-2">
          <ScoreDots score={displayScore} interactive onChange={handleScoreChange} />
          <span className="text-xs font-semibold" style={{ color: theme.inkLight }}>
            {t(cfg.label)}
          </span>
          {item.userMatchScore !== null && item.userMatchScore !== undefined && (
            <button
              onClick={() => onUpdate({ ...item, userMatchScore: null })}
              className="text-xs underline opacity-50 hover:opacity-80"
              style={{ color: theme.inkLight }}
            >
              {t('reset')}
            </button>
          )}
        </div>

        {/* Abbreviated resume examples */}
        {item.resumeExamples?.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <BookOpen className="w-3 h-3 opacity-50" style={{ color: theme.inkMed }} />
              <span
                className="text-xs font-bold uppercase tracking-wider opacity-60"
                style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', letterSpacing: '0.06em', color: theme.inkMed, fontWeight: 700 }}
              >
                {t('From your resume')}
              </span>
            </div>
            <div className="space-y-1">
              {item.resumeExamples.slice(0, 2).map((ex, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <span
                    className="w-4 h-4 rounded text-xs flex items-center justify-center shrink-0 mt-0.5 font-bold opacity-70"
                    style={{ color: theme.inkMed, background: `${theme.strip}40` }}
                  >
                    {i + 1}
                  </span>
                  <span className="text-xs line-clamp-1 opacity-75" style={{ color: theme.inkMed }}>{ex}</span>
                </div>
              ))}
              {item.resumeExamples.length > 2 && (
                <p
                  className="text-xs pl-5 opacity-40 italic"
                  style={{ fontFamily: 'Caveat, cursive', fontSize: '13px', color: theme.inkMed }}
                >
                  {t('+{n} more — tap to expand', { n: item.resumeExamples.length - 2 })}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Notes — always visible, handwriting feel */}
        <div style={{ borderTop: `1px dashed ${theme.divider}`, paddingTop: '10px' }}>
          <span
            className="block mb-1.5 opacity-50"
            style={{ fontFamily: 'Caveat, cursive', fontSize: '14px', fontWeight: 600, color: theme.inkMed, letterSpacing: '0.04em' }}
          >
            ✎ {t('your notes')}
          </span>
          <textarea
            value={notes}
            onChange={e => { setNotes(e.target.value); setNotesSaved(false) }}
            onBlur={saveNotes}
            rows={2}
            placeholder={t('jot down your thoughts, examples, reminders...')}
            className="w-full focus:outline-none resize-none placeholder:opacity-30"
            style={{
              background: 'transparent',
              fontFamily: 'Caveat, cursive',
              fontSize: '15px',
              color: theme.inkMed,
              ...notesLinesStyle,
            }}
          />
          <div className="flex justify-end h-4 mt-0.5">
            {notesSaved ? (
              <span className="text-xs flex items-center gap-1 opacity-60" style={{ fontFamily: 'Caveat, cursive', color: theme.inkMed }}>
                <Check className="w-3 h-3" /> {t('saved')}
              </span>
            ) : notes !== (item.notes || '') ? (
              <button
                onClick={saveNotes}
                className="text-xs opacity-60 hover:opacity-90 underline"
                style={{ fontFamily: 'Caveat, cursive', color: theme.inkMed }}
              >
                {t('save')}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Expanded section */}
      {expanded && (
        <div
          className="px-4 pb-5 space-y-4"
          style={{ borderTop: `2px solid ${theme.divider}`, paddingTop: '14px' }}
          onClick={e => e.stopPropagation()}
        >
          {/* Full description */}
          <p className="text-xs leading-relaxed opacity-70" style={{ color: theme.inkMed }}>
            {item.description}
          </p>

          {/* Full resume examples */}
          {item.resumeExamples?.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <BookOpen className="w-3.5 h-3.5 opacity-50" style={{ color: theme.inkMed }} />
                <span
                  className="opacity-60 font-bold"
                  style={{ fontFamily: 'Caveat, cursive', fontSize: '14px', color: theme.inkMed }}
                >
                  {t('From your resume — full detail')}
                </span>
              </div>
              <div className="space-y-2">
                {item.resumeExamples.map((ex, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span
                      className="w-5 h-5 rounded text-xs flex items-center justify-center shrink-0 mt-0.5 font-bold opacity-70"
                      style={{ color: theme.inkMed, background: `${theme.strip}40` }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-sm leading-relaxed opacity-80" style={{ color: theme.inkMed }}>{ex}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Talking points */}
          {item.talkingPoints?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 opacity-50" style={{ color: theme.inkMed }} />
                  <span
                    className="opacity-60 font-bold"
                    style={{ fontFamily: 'Caveat, cursive', fontSize: '14px', color: theme.inkMed }}
                  >
                    {t('interview talking points')}
                  </span>
                </div>
                <button
                  onClick={() => copyText(item.talkingPoints.join('\n• '), item.id)}
                  className="flex items-center gap-1 text-xs opacity-40 hover:opacity-70 transition-opacity"
                  style={{ color: theme.inkMed }}
                >
                  {copiedId === item.id
                    ? <><Check className="w-3 h-3" /> {t('copied')}</>
                    : <><Copy className="w-3 h-3" /> {t('copy')}</>
                  }
                </button>
              </div>
              <ul className="space-y-2">
                {item.talkingPoints.map((tp, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="opacity-40 mt-0.5 shrink-0 font-bold" style={{ color: theme.inkMed }}>›</span>
                    <span className="text-sm leading-relaxed opacity-75" style={{ color: theme.inkMed }}>{tp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
