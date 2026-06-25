import React, { useState } from 'react'
import { ScoreBadge, ScoreDots } from './ScoreBadge.jsx'

// Post-it colour themes per category — fixed light "sticky note" tints in both
// app modes, each with an adhesive strip and a dark ink for text.
const CARD_THEMES = {
  responsibility: { bg: '#fefce8', strip: '#fbbf24', divider: '#fde68a', ink: '#78350f', notesLine: 'rgba(180,130,0,0.15)', label: 'Responsibility' },
  required:       { bg: '#fdf4ff', strip: '#c084fc', divider: '#e9d5ff', ink: '#581c87', notesLine: 'rgba(140,80,200,0.12)', label: 'Required' },
  preferred:      { bg: '#f0fdf4', strip: '#4ade80', divider: '#bbf7d0', ink: '#166534', notesLine: 'rgba(30,140,80,0.12)', label: 'Preferred' },
  role:           { bg: '#eff6ff', strip: '#60a5fa', divider: '#bfdbfe', ink: '#1e40af', notesLine: 'rgba(40,90,200,0.12)', label: 'Role-specific' },
}

// Deterministic subtle tilt so a board of cards looks hand-placed.
function cardRotation(seed) {
  const s = String(seed)
  const hash = s.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return ((hash % 7) - 3) * 0.28
}

/**
 * Career Coach — PostitCard
 * The signature assessment data card: a near-square sticky note with a hand
 * tilt, an adhesive colour strip, a stamped category label, resume evidence,
 * an editable 5-dot score, and a handwritten "your notes" area.
 */
export function PostitCard({
  category = 'responsibility',
  title = '',
  score = 3,
  resumeExamples = [],
  notes: notesProp = '',
  defaultExpanded = false,
  description = '',
  talkingPoints = [],
  onScoreChange,
  seed,
  style = {},
}) {
  const theme = CARD_THEMES[category] || CARD_THEMES.responsibility
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [notes, setNotes] = useState(notesProp)
  const rotation = cardRotation(seed ?? title)

  return (
    <div
      className="cc-postit"
      style={{
        backgroundColor: theme.bg,
        transform: `rotate(${rotation}deg)`,
        boxShadow: 'var(--shadow-postit)',
        borderRadius: 'var(--radius-postit)',
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* Adhesive strip */}
      <div style={{ height: 7, background: theme.strip, opacity: 0.85 }} />

      {/* Title row (click to expand) */}
      <div onClick={() => setExpanded(e => !e)} style={{ padding: '12px 16px 8px', cursor: 'pointer', userSelect: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.6, color: theme.ink, marginBottom: 5 }}>
              {theme.label}
            </span>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 700, lineHeight: 1.35, color: theme.ink }}>{title}</h3>
          </div>
          <ScoreBadge score={score} />
        </div>
      </div>

      <div style={{ padding: '0 16px 16px' }}>
        {/* Editable score dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 10px' }}>
          <ScoreDots score={score} interactive onChange={onScoreChange} />
        </div>

        {/* Resume evidence */}
        {resumeExamples.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', opacity: 0.65, color: theme.ink, marginBottom: 5 }}>
              From your resume
            </span>
            {resumeExamples.slice(0, expanded ? resumeExamples.length : 2).map((ex, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
                <span style={{ width: 16, height: 16, borderRadius: 4, fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2, color: theme.ink, background: theme.strip + '40', opacity: 0.8 }}>{i + 1}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, opacity: 0.78, color: theme.ink, lineHeight: 1.4 }}>{ex}</span>
              </div>
            ))}
            {!expanded && resumeExamples.length > 2 && (
              <p style={{ margin: '2px 0 0 22px', fontFamily: 'var(--font-display)', fontSize: 13, fontStyle: 'italic', opacity: 0.5, color: theme.ink }}>
                +{resumeExamples.length - 2} more — tap to expand
              </p>
            )}
          </div>
        )}

        {/* Expanded detail */}
        {expanded && description && (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: 12, lineHeight: 1.6, opacity: 0.72, color: theme.ink, margin: '0 0 12px' }}>{description}</p>
        )}
        {expanded && talkingPoints.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px' }}>
            {talkingPoints.map((tp, i) => (
              <li key={i} style={{ display: 'flex', gap: 7, marginBottom: 6 }}>
                <span style={{ color: theme.ink, opacity: 0.4, fontWeight: 700 }}>›</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, lineHeight: 1.5, opacity: 0.78, color: theme.ink }}>{tp}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Notes */}
        <div style={{ borderTop: `1px dashed ${theme.divider}`, paddingTop: 10 }}>
          <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, opacity: 0.55, color: theme.ink, marginBottom: 4 }}>✎ your notes</span>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="jot down your thoughts, examples, reminders…"
            style={{
              width: '100%', resize: 'none', border: 'none', outline: 'none', background: 'transparent',
              fontFamily: 'var(--font-display)', fontSize: 15, color: theme.ink,
              backgroundImage: `repeating-linear-gradient(transparent, transparent 27px, ${theme.notesLine} 27px, ${theme.notesLine} 28px)`,
              lineHeight: '28px', paddingTop: 4,
            }}
          />
        </div>
      </div>
    </div>
  )
}
