import React from 'react'
import { Icon } from '../core/Icon.jsx'

/**
 * Career Coach — TabNav
 * The header tab bar: a dark inset pill rail with a solid amber pill on the
 * active tab. The "Pro" tab is tinted amber with a sparkles glyph. This is the
 * primary workflow nav (Analysis · Interview Prep · + New Analysis · Pro).
 */
export function TabNav({
  tabs = [
    { id: 'analysis', label: 'Analysis' },
    { id: 'prep', label: 'Interview Prep' },
    { id: 'new', label: '+ New Analysis' },
    { id: 'pro', label: 'Pro', pro: true },
  ],
  activeId,
  onChange,
  style = {},
}) {
  const active = activeId ?? tabs[0]?.id
  return (
    <nav style={{
      display: 'inline-flex', alignItems: 'center', gap: 2, padding: 4,
      borderRadius: 'var(--radius-lg)', background: 'var(--bg-header-nav)',
      overflowX: 'auto', ...style,
    }} className="no-scrollbar">
      {tabs.map(tab => {
        const isActive = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange?.(tab.id)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 'var(--radius-md)', border: 'none',
              fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600,
              whiteSpace: 'nowrap', flexShrink: 0, cursor: 'pointer',
              transition: 'background var(--dur-base) ease, color var(--dur-base) ease',
              background: isActive ? '#fbbf24' : 'transparent',
              color: isActive ? '#2c1f14' : (tab.pro ? '#fbbf24' : 'var(--text-header-muted)'),
            }}
          >
            {tab.pro && <Icon name="sparkles" size={14} />}
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}
