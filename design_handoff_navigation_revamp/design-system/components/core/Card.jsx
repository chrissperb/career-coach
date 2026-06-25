import React from 'react'

/**
 * Career Coach — Card
 * The basic warm surface container. Soft 12px radius, hairline warm border, low
 * shadow. `tint` switches to the callout/banner fill; `pad` controls padding.
 */
export function Card({ tint = false, pad = 'md', style = {}, children, ...rest }) {
  const pads = { none: 0, sm: '14px', md: '20px 22px', lg: '28px 30px' }
  return (
    <div
      style={{
        background: tint ? 'var(--surface-tint)' : 'var(--surface-card)',
        border: `1px solid ${tint ? 'var(--border-tint)' : 'var(--border-card)'}`,
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-card)',
        padding: pads[pad],
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  )
}
