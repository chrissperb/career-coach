import { useState, useRef } from 'react'
import { useLang } from '../i18n.jsx'

// The Engine Room "lip" — bottom-LEFT corner of the Journey page: a page corner
// peeling back (mirror of the Landing Zone lip, bottom-right) to reveal a dark
// green engine surface with the brass "in the tank" lamp. Drag it diagonally
// like flipping a page (~90px opens The Engine Room) or just click.

export default function EngineLip({ onOpen }) {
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
    // Bottom-left corner: peel grows dragging right or up.
    const d = Math.max(e.clientX - start.current.x, start.current.y - e.clientY)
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
      title={t('Peel open The Engine Room')}
      aria-label={t('Peel open The Engine Room')}
      style={{ position: 'fixed', left: 0, bottom: 0, width: SIZE + peel, height: SIZE + peel, zIndex: 45, cursor: 'grab', touchAction: 'none', userSelect: 'none' }}
    >
      {/* Revealed green "in the tank" engine surface under the fold */}
      <div className="overflow-hidden" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 30% 80%, #1e3a24, #0f1a12 85%)', clipPath: 'polygon(0 0, 0 100%, 100% 100%)', boxShadow: 'inset -2px 2px 10px rgba(0,0,0,0.4)' }}>
        <div className="text-center" style={{ position: 'absolute', left: 6, bottom: 8, width: 92, transform: 'rotate(45deg) translate(-4px, 2px)', transformOrigin: 'bottom left' }}>
          {/* Mini brass lamp with a green fuel belly */}
          <svg viewBox="0 0 64 40" width="34" height="21" aria-hidden="true" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}>
            <defs>
              <linearGradient id="ccLipBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="0.55" stopColor="#f2b945" /><stop offset="1" stopColor="#9c6f24" /></linearGradient>
              <clipPath id="ccLipFill"><path d="M8 28 C8 18 20 15 32 15 C46 15 54 19 54 25 C54 31 44 35 32 35 C20 35 8 34 8 28 Z" /></clipPath>
            </defs>
            <path d="M8 28 C8 18 20 15 32 15 C46 15 54 19 54 25 C54 31 44 35 32 35 C20 35 8 34 8 28 Z" fill="#12241a" />
            <g clipPath="url(#ccLipFill)"><rect x="0" y="23" width="64" height="16" fill="#4ade80" opacity="0.92" /><rect x="0" y="22" width="64" height="2.5" fill="#fff" opacity="0.4" /></g>
            <path d="M8 28 C8 18 20 15 32 15 C46 15 54 19 54 25 C54 31 44 35 32 35 C20 35 8 34 8 28 Z" fill="none" stroke="url(#ccLipBrass)" strokeWidth="2.4" />
            <ellipse cx="30" cy="15" rx="9" ry="3" fill="#f2b945" stroke="#7a531c" strokeWidth="1.1" />
            <circle cx="30" cy="10.5" r="2.3" fill="#ffe08a" stroke="#7a531c" strokeWidth="1" />
            <path d="M54 24 C62 21 65 15 61 10 L56 13 C57 18 52 22 47 23 Z" fill="url(#ccLipBrass)" stroke="#7a531c" strokeWidth="1.1" />
            <path d="M7 25 C-1 24 0 36 8 34" fill="none" stroke="#9c6f24" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 12.5, fontWeight: 700, color: '#eafff0', lineHeight: 1.05, whiteSpace: 'nowrap' }}>{t('The Engine Room')}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 9.5, color: '#86efac', whiteSpace: 'nowrap' }}>{t('what keeps it running →')}</div>
        </div>
      </div>
      {/* The peeling page corner (bottom-left) */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(45deg, #efe6cc 0%, #f5efdd 45%, #fffdf2 50%, var(--bg-page) 50.5%)', clipPath: `polygon(0 0, 0 ${peel}%, ${100 - peel}% 100%, 100% 100%)`, filter: 'drop-shadow(4px -4px 8px rgba(0,0,0,0.25))', transition: dragging ? 'none' : 'clip-path 0.28s var(--ease-out)' }} />
    </div>
  )
}
