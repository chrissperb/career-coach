import { useEffect, useRef, useState } from 'react'
import { Moon, Sun, HelpCircle, Cloud, CloudOff, Compass, FileText } from 'lucide-react'

// The Coach's Lamp — a floating brass lamp that "uncorks" into a radial
// weapon-wheel of the app's controls. Replaces the old top-right cluster so the
// header can hand prime real estate to the job picker.
//
// All behavior is driven by props from App.jsx; this component owns no app
// state beyond open/closed and which puck is hovered.

const RADIUS = 138          // px from lamp center to each puck
const PUCK = 46             // puck diameter
const CLOSE_DELAY = 260     // ms grace period before the wheel furls

// The Post's puck glyph — a tiny LinkedIn-style post (rounded rect + avatar
// circle + text lines). Same 18px footprint + stroke voice as the lucide set.
function PostGlyph({ className, style }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="7.6" cy="9" r="1.7" />
      <path d="M11.4 8.2h6.2 M11.4 10h4.2 M6 13.6h12 M6 16.4h9" />
    </svg>
  )
}

export default function GenieMenu({
  t,
  darkMode, onToggleTheme,
  lang, onToggleLang,
  companion, onToggleCompanion,
  onTour,
  user, onSync,
  onThePost,
  onClassifieds,
}) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState(null)
  const closeTimer = useRef(null)
  const rootRef = useRef(null)

  // The pucks, ordered from the bottom of the arc up to the top.
  const items = [
    // The Post — the founder's launch note; the newest puck holds the bottom
    // of the arc.
    onThePost && { key: 'thepost', label: t('The Post'), icon: PostGlyph, tint: '#8ec3ea', onClick: onThePost },
    // Classifieds — candidate-route only (the prop is simply not passed
    // elsewhere): the newspaper of jobs matched to your résumé.
    onClassifieds && { key: 'classifieds', label: t('Classifieds'), icon: FileText, tint: '#d8c9a3', onClick: onClassifieds },
    {
      key: 'sync',
      label: user ? t('Synced') : t('Sign in to sync'),
      icon: user ? Cloud : CloudOff,
      active: !!user,
      tint: user ? '#6ee7b7' : '#d4a56a',
      onClick: onSync,
    },
    { key: 'tour', label: t('Take a tour'), icon: HelpCircle, onClick: onTour },
    {
      key: 'companion',
      label: companion === 'true' ? t('Companion on') : t('Companion'),
      icon: Compass,
      active: companion === 'true',
      onClick: () => onToggleCompanion(companion !== 'true'),
    },
    {
      key: 'theme',
      label: darkMode ? t('Light mode') : t('Dark mode'),
      icon: darkMode ? Sun : Moon,
      onClick: onToggleTheme,
    },
    {
      key: 'lang',
      label: lang === 'pt' ? t('English') : t('Português'),
      flag: lang === 'pt' ? '🇧🇷' : '🇺🇸',
      onClick: onToggleLang,
    },
  ].filter(Boolean)

  // Fan the pucks across a quarter-arc that opens toward screen-center (left),
  // symmetric about straight-left (180°).
  const spread = 122                                   // total arc sweep, degrees
  const step = items.length > 1 ? spread / (items.length - 1) : 0
  const start = 180 - spread / 2

  function cancelClose() {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null }
  }
  function scheduleClose() {
    cancelClose()
    closeTimer.current = setTimeout(() => { setOpen(false); setHovered(null) }, CLOSE_DELAY)
  }
  useEffect(() => () => cancelClose(), [])

  // Esc furls the wheel; click outside furls it too.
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
      className="genie-root"
      onMouseEnter={() => { cancelClose(); setOpen(true) }}
      onMouseLeave={scheduleClose}
      onFocus={() => { cancelClose(); setOpen(true) }}
      onBlur={scheduleClose}
    >
      {/* Pucks */}
      {items.map((item, i) => {
        const angle = (start + step * i) * Math.PI / 180
        const dx = open ? Math.cos(angle) * RADIUS : 0
        const dy = open ? Math.sin(angle) * RADIUS : 0
        const Icon = item.icon
        const isHot = hovered === item.key
        return (
          <button
            key={item.key}
            type="button"
            tabIndex={open ? 0 : -1}
            aria-label={item.label}
            aria-pressed={item.active != null ? !!item.active : undefined}
            onClick={() => { item.onClick?.(); }}
            onMouseEnter={() => setHovered(item.key)}
            onMouseLeave={() => setHovered(h => (h === item.key ? null : h))}
            onFocus={() => setHovered(item.key)}
            className="genie-puck"
            style={{
              width: PUCK, height: PUCK,
              transform: `translate(${dx}px, ${dy}px) scale(${open ? 1 : 0.2})`,
              opacity: open ? 1 : 0,
              transitionDelay: open ? `${i * 32}ms` : `${(items.length - i) * 18}ms`,
              pointerEvents: open ? 'auto' : 'none',
              ...(item.active
                ? { background: 'radial-gradient(circle at 35% 30%, #ffe08a, #fbbf24 70%)', borderColor: '#fbbf24', color: '#2c1f14' }
                : {}),
            }}
          >
            {item.flag
              ? <span aria-hidden="true" style={{ fontSize: 19, lineHeight: 1 }}>{item.flag}</span>
              : <Icon className="w-[18px] h-[18px]" style={item.tint && !item.active ? { color: item.tint } : undefined} />}
            {item.badge && <span className="genie-puck-badge">{item.badge}</span>}
            <span className="genie-label" style={{ opacity: isHot ? 1 : 0, transform: isHot ? 'translateX(0)' : 'translateX(8px)' }}>
              {item.label}
            </span>
          </button>
        )
      })}

      {/* The lamp itself */}
      <button
        type="button"
        className={`genie-lamp${open ? ' is-open' : ''}`}
        aria-label={t('Open menu')}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <span className="genie-glow" aria-hidden="true" />
        <span className="genie-smoke" aria-hidden="true" />
        <Lamp />
      </button>
    </div>
  )
}

// A small brass oil-lamp. Gold fill so it reads against the warm header.
// Exported so the mobile bottom bar can reuse the exact same glyph (at a
// smaller size) for its menu button, keeping brand fidelity with desktop.
export function Lamp({ width = 38, height = 26 } = {}) {
  return (
    <svg viewBox="0 0 64 44" width={width} height={height} aria-hidden="true" className="genie-lamp-svg" style={{ transform: 'scaleX(-1)' }}>
      <defs>
        <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.5" stopColor="#f2b945" />
          <stop offset="1" stopColor="#b9842f" />
        </linearGradient>
      </defs>
      {/* body */}
      <path d="M10 30 C10 20 22 17 32 17 C44 17 54 21 54 27 C54 33 45 37 32 37 C20 37 10 36 10 30 Z" fill="url(#brass)" stroke="#7a531c" strokeWidth="1.4" />
      {/* lid + knob */}
      <ellipse cx="31" cy="17" rx="9" ry="3" fill="#f2b945" stroke="#7a531c" strokeWidth="1.2" />
      <circle cx="31" cy="12" r="2.4" fill="#ffe08a" stroke="#7a531c" strokeWidth="1" />
      {/* spout */}
      <path d="M54 26 C60 24 63 21 62 17 L58 18 C58 21 56 23 53 24 Z" fill="url(#brass)" stroke="#7a531c" strokeWidth="1.2" />
      {/* handle */}
      <path d="M11 27 C2 26 3 35 10 34" fill="none" stroke="#b9842f" strokeWidth="2.6" strokeLinecap="round" />
      {/* shine */}
      <path d="M18 24 C24 21 38 21 44 24" fill="none" stroke="#fff7df" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
