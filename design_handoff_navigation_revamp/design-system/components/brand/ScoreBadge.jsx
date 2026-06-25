import React from 'react'

// 1–5 score scale → label, fill colour, and soft chip tint. Mirrors the shipped
// ScoreBadge: 5 Exceptional · 4 Strong · 3 Partial · 2 Limited · 1 Gap.
const SCORE_CONFIG = {
  5: { label: 'Exceptional', dot: '#10b981', chipBg: '#d1fae5', chipText: '#065f46', chipBorder: '#a7f3d0' },
  4: { label: 'Strong',      dot: '#0ea5e9', chipBg: '#e0f2fe', chipText: '#075985', chipBorder: '#bae6fd' },
  3: { label: 'Partial',     dot: '#f59e0b', chipBg: '#fef3c7', chipText: '#92400e', chipBorder: '#fde68a' },
  2: { label: 'Limited',     dot: '#f97316', chipBg: '#ffedd5', chipText: '#9a3412', chipBorder: '#fed7aa' },
  1: { label: 'Gap',         dot: '#ef4444', chipBg: '#fee2e2', chipText: '#991b1b', chipBorder: '#fecaca' },
}

export function getScoreConfig(score) {
  return SCORE_CONFIG[score] || SCORE_CONFIG[3]
}

/**
 * Career Coach — ScoreBadge
 * The fit-verdict chip: a tinted pill + coloured dot + label for a 1–5 score.
 */
export function ScoreBadge({ score = 3, style = {} }) {
  const cfg = getScoreConfig(score)
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      padding: '2px 9px', borderRadius: 'var(--radius-full)',
      fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 600,
      background: cfg.chipBg, color: cfg.chipText, border: `1px solid ${cfg.chipBorder}`,
      ...style,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}

/**
 * The 5-dot score bar. `interactive` makes dots clickable (hover scales up).
 */
export function ScoreDots({ score = 3, interactive = false, onChange, style = {} }) {
  const cfg = getScoreConfig(score)
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', ...style }}>
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= score
        return (
          <button
            key={i}
            type="button"
            onClick={() => interactive && onChange?.(i)}
            title={interactive ? `Set score to ${i}` : undefined}
            style={{
              width: 10, height: 10, borderRadius: '50%', border: 'none', padding: 0,
              background: filled ? cfg.dot : 'var(--track)',
              cursor: interactive ? 'pointer' : 'default',
              transition: 'transform var(--dur-fast) ease, background var(--dur-fast) ease',
            }}
            onMouseEnter={e => { if (interactive) e.currentTarget.style.transform = 'scale(1.25)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}
          />
        )
      })}
    </div>
  )
}
