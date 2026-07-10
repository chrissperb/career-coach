import { useState, useLayoutEffect, useEffect, useCallback, useRef } from 'react'
import { X, ArrowRight, ArrowLeft } from 'lucide-react'
import { useLang } from '../i18n.jsx'
import { track } from '../lib/analytics.js'

export const TOUR_FLAG = 'cc_tour_done'

// Lightweight, dependency-free product tour.
// steps: [{ target: '<data-tour value>', title, body, tab?, placement? }]
// onNavigate(tab) is called before a step that lives on another tab.
export default function Tour({ steps, onClose, onNavigate }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const { t } = useLang()
  const cardRef = useRef(null)
  const [cardH, setCardH] = useState(0)

  const step = steps[i]

  // Switch tab if this step lives elsewhere.
  useEffect(() => {
    if (step?.tab) onNavigate?.(step.tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  const measure = useCallback(() => {
    if (!step) return
    const el = document.querySelector(`[data-tour="${step.target}"]`)
    if (!el) { setRect(null); return }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const r = el.getBoundingClientRect()
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
  }, [step])

  // Measure after the tab switch / DOM settle.
  useLayoutEffect(() => {
    const t = setTimeout(measure, step?.tab ? 220 : 60)
    return () => clearTimeout(t)
  }, [i, measure, step])

  // Keep the card's own height so mobile placement can clamp it inside the safe
  // area (between the fixed top bar and bottom tab bar).
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight)
  }, [i, rect])

  useEffect(() => {
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [measure])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  const last = i === steps.length - 1
  function next() { last ? finish() : setI(i + 1) }
  function prev() { if (i > 0) setI(i - 1) }
  function finish() {
    try { localStorage.setItem(TOUR_FLAG, 'true') } catch {}
    track('tour_completed', { lastStep: i, steps: steps.length })
    onClose()
  }

  if (!step) return null

  const pad = 8
  const spot = rect && {
    top: rect.top - pad,
    left: rect.left - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  }

  // Tooltip placement: below the target unless it's in the lower half.
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  // On phones the shell adds a fixed top bar and bottom tab bar — keep the card
  // clear of both. Desktop keeps its original, untouched positioning.
  const MOBILE = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  const TOP_INSET = MOBILE ? 60 : 0
  const BOTTOM_INSET = MOBILE ? 84 : 0

  let below = !rect || rect.top + rect.height / 2 < vh / 2
  if (MOBILE && rect) {
    const roomBelow = vh - BOTTOM_INSET - (rect.top + rect.height) - 16
    below = roomBelow > cardH + 12
  }

  let tipStyle
  if (!rect) {
    tipStyle = { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
  } else if (MOBILE) {
    const cardW = Math.min(340, vw - 24)
    let top = below ? rect.top + rect.height + pad + 12 : rect.top - pad - 12 - cardH
    top = Math.max(TOP_INSET + 8, Math.min(top, vh - BOTTOM_INSET - 8 - cardH))
    tipStyle = { position: 'fixed', top, left: Math.max(12, Math.min(rect.left, vw - cardW - 12)) }
  } else {
    tipStyle = {
      position: 'fixed',
      top: below ? rect.top + rect.height + pad + 12 : undefined,
      bottom: below ? undefined : vh - rect.top + pad + 12,
      left: Math.max(16, Math.min(rect.left, vw - 360)),
    }
  }

  return (
    <div className="fixed inset-0 z-[60]" style={{ pointerEvents: 'auto' }}>
      {/* Spotlight: a transparent hole punched out of a dark scrim via box-shadow */}
      {spot ? (
        <div
          onClick={next}
          style={{
            position: 'fixed',
            top: spot.top, left: spot.left, width: spot.width, height: spot.height,
            borderRadius: '10px',
            boxShadow: '0 0 0 9999px rgba(20,12,6,0.66)',
            border: '2px solid #fbbf24',
            transition: 'all 0.25s ease',
            pointerEvents: 'none',
          }}
        />
      ) : (
        <div onClick={next} style={{ position: 'fixed', inset: 0, background: 'rgba(20,12,6,0.66)' }} />
      )}

      {/* Tooltip card */}
      <div
        ref={cardRef}
        style={{
          ...tipStyle,
          width: 340,
          maxWidth: 'calc(100vw - 32px)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-card)',
          borderRadius: '10px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
          zIndex: 61,
        }}
        className="p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 style={{ fontFamily: 'Caveat, cursive', fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {t(step.title)}
          </h3>
          <button onClick={finish} aria-label={t('Skip tour')} className="shrink-0" style={{ color: 'var(--text-muted)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{t(step.body)}</p>

        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <span key={idx} className="rounded-full transition-all"
                style={{ width: idx === i ? '16px' : '6px', height: '6px', background: idx === i ? '#fbbf24' : 'var(--track)' }} />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {i > 0 && (
              <button onClick={prev} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md transition-colors hover:opacity-80"
                style={{ color: 'var(--text-secondary)' }}>
                <ArrowLeft className="w-3.5 h-3.5" /> {t('Back')}
              </button>
            )}
            <button onClick={next} className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md transition-all hover:opacity-90"
              style={{ background: '#92400e', color: '#fef9ec' }}>
              {last ? t('Done') : t('Next')} {!last && <ArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
        <button onClick={finish} className="mt-2 text-[11px] w-full text-center transition-opacity hover:opacity-100"
          style={{ color: 'var(--text-muted)', opacity: 0.7 }}>
          {t('Skip tour')}
        </button>
      </div>
    </div>
  )
}
