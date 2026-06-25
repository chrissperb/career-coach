import React, { useState } from 'react'

/**
 * Career Coach — Input
 * Warm text field on the input surface. `multiline` renders a textarea; set
 * `lined` for the notebook-ruled "your notes" look. Focus shows the amber ring.
 */
export function Input({
  multiline = false,
  lined = false,
  rows = 4,
  leftIcon = null,
  style = {},
  ...rest
}) {
  const [focus, setFocus] = useState(false)

  const fieldStyle = {
    width: '100%',
    fontFamily: lined ? 'var(--font-display)' : 'var(--font-body)',
    fontSize: lined ? '16px' : 'var(--text-base)',
    color: 'var(--text-primary)',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    resize: multiline ? 'vertical' : undefined,
    ...(lined ? {
      backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, rgba(0,0,0,0.09) 27px, rgba(0,0,0,0.09) 28px)',
      lineHeight: '28px',
      paddingTop: '4px',
    } : null),
  }

  const wrap = {
    display: 'flex',
    alignItems: multiline ? 'flex-start' : 'center',
    gap: '9px',
    background: 'var(--surface-input)',
    border: `1px solid ${focus ? 'var(--accent)' : 'var(--border-input)'}`,
    borderRadius: 'var(--radius-md)',
    padding: multiline ? '12px 14px' : '10px 13px',
    transition: 'border-color var(--dur-base) ease',
    boxShadow: focus ? '0 0 0 3px rgba(217,119,6,0.12)' : 'none',
    ...style,
  }

  return (
    <div style={wrap}>
      {leftIcon && <span style={{ color: 'var(--text-muted)', marginTop: multiline ? '2px' : 0 }}>{leftIcon}</span>}
      {multiline
        ? <textarea rows={rows} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={fieldStyle} {...rest} />
        : <input onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={fieldStyle} {...rest} />}
    </div>
  )
}
