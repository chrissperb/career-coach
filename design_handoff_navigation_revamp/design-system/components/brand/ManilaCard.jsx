import React from 'react'
import { StampLabel } from './StampLabel.jsx'

// A manila clasp envelope (landscape, metal-clasp center) — a physical mailer,
// not an email glyph. The Prep Package "special delivery" icon.
function ManilaEnvelope({ size = 28, color = 'currentColor' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="1.6" />
      <path d="M3 9h18" />
      <circle cx="12" cy="14.25" r="1.9" />
      <path d="M12 12.35v-1.1M12 16.15v1.1M10.1 14.25H9M15 14.25h-1.1" />
    </svg>
  )
}

/**
 * Career Coach — ManilaCard
 * The Prep Package landing card: a manila folder with a tab, an inner document
 * that peeks out and slides up on hover, an envelope badge, and the distressed
 * "Special Delivery" stamp. Click to open the dossier flow.
 */
export function ManilaCard({
  title = 'Prep Package',
  subtitle = 'Add who you’re meeting and get a tailored game plan.',
  onClick,
  style = {},
}) {
  const [hover, setHover] = React.useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        position: 'relative', width: '100%', maxWidth: 560, textAlign: 'left',
        border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
        perspective: '1000px', ...style,
      }}
    >
      {/* Inner document — peeks out, slides further up on hover */}
      <div style={{
        position: 'absolute', left: 24, right: 24, top: -4, height: 96,
        borderRadius: '6px 6px 0 0', background: '#fdfaf0', border: '1px solid #e7dcc0',
        boxShadow: '0 -3px 10px rgba(0,0,0,0.12)',
        transform: hover ? 'translateY(-24px)' : 'translateY(0)',
        transition: 'transform 0.3s var(--ease-out)',
      }}>
        <div style={{ padding: '12px 16px 0', opacity: 0.7, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ height: 6, borderRadius: 3, width: '58%', background: '#cbb98c' }} />
          <div style={{ height: 6, borderRadius: 3, width: '86%', background: '#e0d2ac' }} />
          <div style={{ height: 6, borderRadius: 3, width: '47%', background: '#e0d2ac' }} />
        </div>
      </div>

      {/* Folder front cover */}
      <div style={{
        position: 'relative', borderRadius: 'var(--radius-lg)', padding: '22px 24px',
        background: 'linear-gradient(160deg,#ecdcb0,#e0c98c)', border: '1px solid #cdb277',
        boxShadow: 'var(--shadow-folder)',
        transform: hover ? 'translateY(-2px)' : 'translateY(0)',
        transition: 'transform 0.3s var(--ease-out)',
      }}>
        {/* Folder tab */}
        <div style={{ position: 'absolute', top: -10, left: 28, height: 12, width: 112, borderRadius: '6px 6px 0 0', background: '#e6cf97', borderTop: '1px solid #cdb277', borderLeft: '1px solid #cdb277', borderRight: '1px solid #cdb277' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: '#5b4423', color: '#ecdcb0' }}>
            <ManilaEnvelope size={28} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: '#5b4423', lineHeight: 1.05 }}>{title}</span>
            <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: 14, marginTop: 4, color: '#7a6033' }}>{subtitle}</span>
          </div>
          <span style={{ flexShrink: 0, color: '#8a6a3a', transform: hover ? 'translateX(4px)' : 'none', transition: 'transform 0.3s var(--ease-out)', fontSize: 22 }}>›</span>
        </div>

        {/* Special Delivery stamp, top-right */}
        <StampLabel size="sm" rotate={-8} style={{ position: 'absolute', right: 12, top: 12 }}>Special Delivery</StampLabel>
      </div>
    </button>
  )
}
