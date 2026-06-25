import React from 'react'

// Patchy alpha mask so the stamp ink looks eroded/distressed like real rubber.
const STAMP_DISTRESS = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='48'%3E%3Cfilter id='d'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='2' stitchTiles='stitch' result='t'/%3E%3CfeComponentTransfer in='t'%3E%3CfeFuncA type='discrete' tableValues='1 1 0 1 1 1 0 1 1 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23d)'/%3E%3C/svg%3E\")"

/**
 * Career Coach — StampLabel
 * A distressed red rubber stamp (eroded ink via fractal-noise mask + multiply
 * blend). The "Special Delivery" / "Interview Dossier" motif of the Prep Package.
 */
export function StampLabel({
  children = 'Special Delivery',
  color = '#b2261e',
  size = 'md',
  rotate = -8,
  style = {},
}) {
  const sizes = {
    sm: { fontSize: 10, padding: '3px 7px', borderWidth: 2, letterSpacing: '0.13em', maxWidth: 86 },
    md: { fontSize: 14, padding: '4px 12px', borderWidth: 2, letterSpacing: '0.14em', maxWidth: 'none' },
    lg: { fontSize: 18, padding: '6px 16px', borderWidth: 3, letterSpacing: '0.14em', maxWidth: 'none' },
  }
  const s = sizes[size] || sizes.md
  return (
    <span style={{
      display: 'inline-block', textAlign: 'center', userSelect: 'none',
      transform: `rotate(${rotate}deg)`,
      color, border: `${s.borderWidth}px solid ${color}`, borderRadius: 4,
      padding: s.padding, maxWidth: s.maxWidth,
      fontFamily: 'var(--font-body)', fontWeight: 800, fontSize: s.fontSize,
      textTransform: 'uppercase', letterSpacing: s.letterSpacing, lineHeight: 1.05,
      mixBlendMode: 'multiply',
      WebkitMaskImage: STAMP_DISTRESS, maskImage: STAMP_DISTRESS,
      WebkitMaskSize: 'cover', maskSize: 'cover',
      ...style,
    }}>
      {children}
    </span>
  )
}
