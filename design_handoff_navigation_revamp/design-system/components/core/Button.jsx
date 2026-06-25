import React, { useState } from 'react'

/**
 * Career Coach — Button
 * The house action control. Primary = saturated amber CTA; secondary = warm
 * card-surface outline; ghost = quiet text button that picks up a faint fill on
 * hover. Sentence-case labels, optional leading icon.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  leftIcon = null,
  rightIcon = null,
  children,
  style = {},
  ...rest
}) {
  const [hover, setHover] = useState(false)

  const sizes = {
    sm: { padding: '6px 14px', fontSize: '13px', borderRadius: 'var(--radius-md)' },
    md: { padding: '10px 20px', fontSize: '15px', borderRadius: 'var(--radius-md)' },
    lg: { padding: '13px 26px', fontSize: '16px', borderRadius: 'var(--radius-lg)' },
  }

  const variants = {
    primary: {
      base: { background: 'var(--accent)', color: 'var(--accent-contrast)', border: '1px solid transparent' },
      hover: { background: 'var(--accent-hover)' },
    },
    secondary: {
      base: { background: 'var(--surface-card)', color: 'var(--text-primary)', border: '1px solid var(--border-card)' },
      hover: { background: 'var(--surface-tint)', borderColor: 'var(--border-tint)' },
    },
    ghost: {
      base: { background: 'transparent', color: 'var(--text-secondary)', border: '1px solid transparent' },
      hover: { background: 'var(--surface-tint)', color: 'var(--text-primary)' },
    },
  }

  const v = variants[variant] || variants.primary

  return (
    <button
      type="button"
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        fontFamily: 'var(--font-body)',
        fontWeight: 600,
        lineHeight: 1.1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'background var(--dur-base) ease, color var(--dur-base) ease, border-color var(--dur-base) ease',
        ...sizes[size],
        ...v.base,
        ...(hover && !disabled ? v.hover : null),
        ...style,
      }}
      {...rest}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  )
}
