import React, { useState, useRef, useEffect } from 'react'

// A small brass oil-lamp (mirrored so the spout points inward from the edge).
function Lamp() {
  return (
    <svg viewBox="0 0 64 44" width="38" height="26" aria-hidden="true" style={{ position: 'relative', zIndex: 2, transform: 'scaleX(-1)', filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.35))' }}>
      <defs>
        <linearGradient id="cc-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.5" stopColor="#f2b945" />
          <stop offset="1" stopColor="#b9842f" />
        </linearGradient>
      </defs>
      <path d="M10 30 C10 20 22 17 32 17 C44 17 54 21 54 27 C54 33 45 37 32 37 C20 37 10 36 10 30 Z" fill="url(#cc-brass)" stroke="#7a531c" strokeWidth="1.4" />
      <ellipse cx="31" cy="17" rx="9" ry="3" fill="#f2b945" stroke="#7a531c" strokeWidth="1.2" />
      <circle cx="31" cy="12" r="2.4" fill="#ffe08a" stroke="#7a531c" strokeWidth="1" />
      <path d="M54 26 C60 24 63 21 62 17 L58 18 C58 21 56 23 53 24 Z" fill="url(#cc-brass)" stroke="#7a531c" strokeWidth="1.2" />
      <path d="M11 27 C2 26 3 35 10 34" fill="none" stroke="#b9842f" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M18 24 C24 21 38 21 44 24" fill="none" stroke="#fff7df" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

const RADIUS = 132
const PUCK = 46
const CLOSE_DELAY = 260

/**
 * Career Coach — CoachLamp ("The Coach's Lamp")
 * The precious floating genie menu: a brass oil-lamp on the right edge that
 * "uncorks" into a radial weapon-wheel of control pucks. Bobs gently, breathes
 * an amber glow, and puffs a smoke wisp when open. Items fan across a quarter
 * arc opening toward screen-center with staggered settle easing.
 */
export function CoachLamp({
  items = [],
  fixed = true,
  style = {},
}) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(null)
  const closeTimer = useRef(null)
  const rootRef = useRef(null)

  const spread = 122
  const step = items.length > 1 ? spread / (items.length - 1) : 0
  const start = 180 - spread / 2

  function cancelClose() { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null } }
  function scheduleClose() { cancelClose(); closeTimer.current = setTimeout(() => { setOpen(false); setHovered(null) }, CLOSE_DELAY) }
  useEffect(() => () => cancelClose(), [])

  useEffect(() => {
    if (!open) return
    function onKey(e) { if (e.key === 'Escape') { setOpen(false); setHovered(null) } }
    function onDown(e) { if (rootRef.current && !rootRef.current.contains(e.target)) { setOpen(false); setHovered(null) } }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onDown) }
  }, [open])

  return (
    <div
      ref={rootRef}
      onMouseEnter={() => { cancelClose(); setOpen(true) }}
      onMouseLeave={scheduleClose}
      style={{
        position: fixed ? 'fixed' : 'absolute',
        right: 18, top: '50%', transform: 'translateY(-50%)',
        width: 56, height: 56, zIndex: 50, ...style,
      }}
    >
      {/* Pucks */}
      {items.map((item, i) => {
        const angle = (start + step * i) * Math.PI / 180
        const dx = open ? Math.cos(angle) * RADIUS : 0
        const dy = open ? Math.sin(angle) * RADIUS : 0
        const isHot = hovered === item.key
        return (
          <button
            key={item.key || i}
            type="button"
            tabIndex={open ? 0 : -1}
            aria-label={item.label}
            onClick={() => item.onClick?.()}
            onMouseEnter={() => setHovered(item.key)}
            onMouseLeave={() => setHovered(h => (h === item.key ? null : h))}
            style={{
              position: 'absolute', top: 5, left: 5, width: PUCK, height: PUCK,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: '50%', cursor: 'pointer',
              border: `1px solid ${item.active ? '#fbbf24' : '#7a531c'}`,
              background: item.active
                ? 'radial-gradient(circle at 35% 30%, #ffe08a, #fbbf24 70%)'
                : 'linear-gradient(160deg, #3a2a1a, #241910)',
              color: item.active ? '#2c1f14' : (item.tint || '#e7c98f'),
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              transform: `translate(${dx}px, ${dy}px) scale(${open ? 1 : 0.2})`,
              opacity: open ? 1 : 0,
              transitionProperty: 'transform, opacity, background, border-color, color',
              transitionDuration: '0.42s, 0.3s, 0.2s, 0.2s, 0.2s',
              transitionTimingFunction: 'cubic-bezier(0.34,1.56,0.64,1)',
              transitionDelay: open ? `${i * 32}ms` : `${(items.length - i) * 18}ms`,
              pointerEvents: open ? 'auto' : 'none',
            }}
          >
            {item.flag
              ? <span aria-hidden="true" style={{ fontSize: 19, lineHeight: 1 }}>{item.flag}</span>
              : item.icon}
            {item.badge && (
              <span style={{ position: 'absolute', top: -4, right: -4, fontSize: 8, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', padding: '1px 4px', borderRadius: 5, background: '#fbbf24', color: '#2c1f14' }}>{item.badge}</span>
            )}
            <span style={{
              position: 'absolute', right: 'calc(100% + 8px)', whiteSpace: 'nowrap',
              fontFamily: 'var(--font-body)', fontSize: 11, fontWeight: 600,
              padding: '4px 8px', borderRadius: 7, background: '#1b130b', color: '#f3e2bf',
              border: '1px solid #7a531c', boxShadow: '0 4px 10px rgba(0,0,0,0.4)', pointerEvents: 'none',
              opacity: isHot ? 1 : 0, transform: isHot ? 'translateX(0)' : 'translateX(8px)',
              transition: 'opacity 0.18s ease, transform 0.18s ease',
            }}>{item.label}</span>
          </button>
        )
      })}

      {/* The lamp */}
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: '50%', cursor: 'pointer',
          background: 'radial-gradient(circle at 38% 30%, #5b4226, #2c1f14 78%)',
          border: '1px solid #7a531c',
          boxShadow: open ? 'var(--shadow-lamp-glow)' : 'var(--shadow-lamp)',
          transform: open ? 'scale(1.08)' : 'scale(1)',
          transition: 'transform 0.25s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.25s ease',
          animation: 'cc-genieBob 4.2s ease-in-out infinite',
        }}
      >
        <span aria-hidden="true" style={{
          position: 'absolute', inset: -6, borderRadius: '50%', pointerEvents: 'none',
          background: 'radial-gradient(circle, rgba(251,191,36,0.45), rgba(251,191,36,0) 68%)',
          animation: `cc-genieGlow ${open ? '1.8s' : '4.2s'} ease-in-out infinite`,
        }} />
        <Lamp />
      </button>
    </div>
  )
}
