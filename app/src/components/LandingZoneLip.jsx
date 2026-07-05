import { useState, useRef } from 'react'
import { useLang } from '../i18n.jsx'

// The lip — a post-it corner peeling back over cork texture, fixed to the
// landing page's bottom-right. Drag it diagonally like flipping a page (peel
// progress drives the clip-path; ~90px opens The Landing Zone) or just click.
const CORK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='c'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.72 0 0 0 0 0.55 0 0 0 0 0.38 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23c)'/%3E%3C/svg%3E\")"

export default function LandingZoneLip({ onOpen }) {
  const { t } = useLang()
  const [drag, setDrag] = useState(0)      // 0..1 peel progress
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState(false)
  const start = useRef(null)
  const SIZE = 130
  const THRESHOLD = 90

  function onDown(e) {
    start.current = { x: e.clientX, y: e.clientY }
    setDragging(true)
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ }
  }
  function onMove(e) {
    if (!start.current) return
    const d = Math.max(start.current.x - e.clientX, start.current.y - e.clientY)
    setDrag(Math.max(0, Math.min(1, d / THRESHOLD)))
  }
  function onUp() {
    if (drag >= 1) onOpen()
    else if (drag < 0.08 && start.current) onOpen() // a plain click also opens
    start.current = null
    setDragging(false)
    setDrag(0)
  }

  const peel = drag * 46 + (hover && !drag ? 10 : 0)
  return (
    <div
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      role="button" tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() } }}
      title={t('Peel open The Landing Zone')}
      aria-label={t('Peel open The Landing Zone')}
      style={{ position: 'fixed', right: 0, bottom: 0, width: SIZE + peel, height: SIZE + peel, zIndex: 45, cursor: 'grab', touchAction: 'none', userSelect: 'none' }}
    >
      {/* Revealed cork board under the fold */}
      <div className="overflow-hidden" style={{ position: 'absolute', inset: 0, background: '#b98d5e', backgroundImage: CORK, clipPath: 'polygon(100% 0, 100% 100%, 0 100%)', boxShadow: 'inset 2px 2px 10px rgba(0,0,0,0.35)' }}>
        <div className="text-center" style={{ position: 'absolute', right: 2, bottom: 8, width: 86, padding: '9px 8px 10px', background: '#fefce8', borderRadius: 2, boxShadow: '0 3px 8px rgba(0,0,0,0.3)', transform: 'rotate(-45deg) translate(6px, 2px)', transformOrigin: 'bottom right' }}>
          <span style={{ position: 'absolute', top: -5, left: '50%', transform: 'translateX(-50%)', width: 11, height: 11, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #ff7a70, #c0271d 65%, #6d120c)', boxShadow: '0 2px 3px rgba(0,0,0,0.35)' }} />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#2c1f14', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{t('The Landing Zone')}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 9.5, color: '#8c7556', whiteSpace: 'nowrap', marginTop: 2 }}>{t('they landed — pin yours next ✎')}</div>
        </div>
      </div>
      {/* The peeling post-it corner */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(315deg, #f3e9b6 0%, #fdf7d8 45%, #fffef2 50%, var(--bg-page) 50.5%)', clipPath: `polygon(100% 0, 100% ${peel}%, ${peel}% 100%, 0 100%)`, filter: 'drop-shadow(-4px -4px 8px rgba(0,0,0,0.25))', transition: dragging ? 'none' : 'clip-path 0.28s var(--ease-out)' }} />
    </div>
  )
}
