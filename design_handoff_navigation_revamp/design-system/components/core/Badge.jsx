import React from 'react'

/**
 * Career Coach — Badge
 * Small status / label pill. `tone` picks a semantic colour. Used for the "Pro"
 * tag, the dismissible "SAMPLE" stamp, the "EXPERT" upskilling flag, etc.
 */
export function Badge({ tone = 'amber', subtle = false, children, style = {}, ...rest }) {
  const tones = {
    amber:   { solid: { background: '#fbbf24', color: '#2c1f14' }, subtle: { background: 'var(--surface-tint)', color: 'var(--text-tint)', border: '1px solid var(--border-tint)' } },
    green:   { solid: { background: '#16a34a', color: '#fff' },     subtle: { background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' } },
    blue:    { solid: { background: '#2563eb', color: '#fff' },     subtle: { background: '#dbeafe', color: '#1e40af', border: '1px solid #bfdbfe' } },
    red:     { solid: { background: '#dc2626', color: '#fff' },     subtle: { background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' } },
    neutral: { solid: { background: 'var(--text-secondary)', color: 'var(--surface-card)' }, subtle: { background: 'var(--surface-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-input)' } },
  }
  const t = tones[tone] || tones.amber
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        fontFamily: 'var(--font-body)',
        fontSize: '11px',
        fontWeight: 800,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        padding: subtle ? '3px 9px' : '3px 8px',
        borderRadius: 'var(--radius-sm)',
        lineHeight: 1.1,
        ...(subtle ? t.subtle : t.solid),
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  )
}
