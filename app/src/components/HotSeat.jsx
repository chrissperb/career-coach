import { useState, useEffect, useMemo, useCallback } from 'react'
import { X, ChevronLeft, ChevronRight, Pin, RefreshCw, Sparkles, RotateCw, Mic } from 'lucide-react'
import { useLang } from '../i18n.jsx'
import { HS_TYPES, hsAccent, hsSortByType, HS_DEFAULT_ACCENT } from '../lib/hotSeat.js'

// A serif for the interviewer's "printed" voice — deliberately NOT the app's
// handwritten Caveat (which belongs to the candidate's own cue cards).
const SERIF = "'Iowan Old Style', Georgia, 'Times New Roman', serif"

// The Hot Seat — a dark "stage" takeover. One likely question at a time under a
// spotlight; flip the card to see how you'd field it. Same pin/Prep-Package
// behavior as the cue cards, deliberately different staging.
export default function HotSeat({ questions, pins, onTogglePin, onClose, loading, error, onRegenerate, canGenerate }) {
  const { t } = useLang()
  const ordered = useMemo(() => [...(questions || [])].sort(hsSortByType), [questions])
  const pinnedList = useMemo(() => {
    const byText = new Map(ordered.map(q => [q.question, q]))
    return pins.map(text => byText.get(text) || { question: text, type: 'About you' }).sort(hsSortByType)
  }, [ordered, pins])

  const [filter, setFilter] = useState(pins.length ? 'pinned' : 'all')
  const shown = filter === 'pinned' ? pinnedList : ordered
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const total = shown.length

  useEffect(() => { setIndex(0); setFlipped(false) }, [filter, total])

  const go = useCallback((dir) => {
    if (!total) return
    setFlipped(false)
    setIndex(i => (i + dir + total) % total)
  }, [total])

  useEffect(() => {
    function onKey(e) {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  const q = shown[index]
  const accent = q ? hsAccent(q) : HS_DEFAULT_ACCENT
  const pinned = q && pins.includes(q.question)

  function FilterBtn({ id, children }) {
    const active = filter === id
    return (
      <button onClick={() => setFilter(id)} className="px-3 py-1 rounded-md text-xs font-medium transition-colors"
        style={active ? { background: '#faf7f0', color: '#221d17' } : { color: '#c9c0b4' }}>
        {children}
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col hs-stage">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <Mic className="w-5 h-5 shrink-0" style={{ color: '#f5d90a' }} />
          <div className="min-w-0">
            <h2 className="truncate" style={{ fontFamily: 'Caveat, cursive', fontSize: 26, fontWeight: 700, letterSpacing: '0.01em', color: '#f7f3ea', lineHeight: 1 }}>
              {t('Are you ready for this?')}
            </h2>
            <p className="text-[11px] truncate" style={{ color: '#a89f90' }}>{t('Questions to walk in ready to answer')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center rounded-lg p-0.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <FilterBtn id="all">{t('All')} {ordered.length}</FilterBtn>
            <FilterBtn id="pinned">📌 {pinnedList.length}</FilterBtn>
          </div>
          <button onClick={onClose} aria-label={t('Close')} title={t('Close (Esc)')}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#e8e2d6' }}>
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stage body */}
      <div className="flex-1 overflow-hidden flex flex-col items-center justify-center px-4 sm:px-6 py-6 relative">
        {total === 0 ? (
          <div className="text-center max-w-sm flex flex-col items-center gap-3">
            {filter === 'pinned' ? (
              <p className="text-sm" style={{ color: '#b8af9f' }}>{t('No pinned questions yet. Pin the ones you want to drill and they’ll wait for you here — and in your Prep Package.')}</p>
            ) : loading ? (
              <>
                <RefreshCw className="w-6 h-6 animate-spin" style={{ color: '#f5d90a' }} />
                <p className="text-sm" style={{ color: '#b8af9f' }}>{t('Lining up the questions they’ll throw at you…')}</p>
              </>
            ) : (
              <>
                <p className="text-sm" style={{ color: '#b8af9f' }}>{error ? t(error) : t('No questions yet.')}</p>
                {canGenerate && onRegenerate && (
                  <button onClick={onRegenerate} className="text-xs inline-flex items-center gap-1.5 hover:opacity-80" style={{ color: '#f5d90a' }}>
                    <Sparkles className="w-3.5 h-3.5" /> {error ? t('Try again') : t('Generate questions')}
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <>
            <div className="w-full max-w-2xl flex items-center gap-2 sm:gap-4">
              <button onClick={() => go(-1)} aria-label={t('Previous')}
                className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:opacity-80"
                style={{ background: 'rgba(255,255,255,0.07)', color: '#e8e2d6' }}>
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* The card under the spotlight */}
              <div className="flex-1 min-w-0 flex justify-center">
                <div className="hs-card-wrap w-full" style={{ maxWidth: 560 }}>
                  <div className={`hs-card ${flipped ? 'is-flipped' : ''}`} style={{ minHeight: 360 }}
                    onClick={() => setFlipped(f => !f)} role="button" tabIndex={0}
                    title={flipped ? t('Flip back') : t('Flip for your angle')}>

                    {/* FRONT — their question (printed/serif) */}
                    <div className="hs-face hs-front" style={{ background: '#faf7f0' }}>
                      <div style={{ height: 7, background: accent }} />
                      <div className="flex flex-col h-full px-7 sm:px-9 pt-6 pb-5" style={{ height: 'calc(100% - 7px)' }}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[11px] font-bold uppercase" style={{ color: accent, letterSpacing: '0.14em' }}>
                            {t(q.type || 'About you')}
                          </span>
                          {/* The whole card flips on click, so the pin needs a
                              generous (~44px) hit area: negative margin + padding
                              expands the target without moving the icon. */}
                          <button
                            onClick={e => { e.stopPropagation(); onTogglePin(q.question) }}
                            title={pinned ? t('Unpin') : t('Pin to drill')} aria-label={pinned ? t('Unpin') : t('Pin')}
                            className="shrink-0 -m-3 p-3 transition-transform hover:scale-110" style={{ color: accent }}>
                            <Pin className="w-5 h-5" style={{ fill: pinned ? 'currentColor' : 'none', opacity: pinned ? 1 : 0.45, transform: pinned ? 'none' : 'rotate(20deg)' }} />
                          </button>
                        </div>
                        <div className="flex-1 flex items-center">
                          <p style={{ fontFamily: SERIF, fontSize: 'clamp(23px, 3.4vw, 31px)', lineHeight: 1.22, color: '#211c16', fontWeight: 500 }}>
                            “{q.question}”
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: accent }}>
                          <RotateCw className="w-3.5 h-3.5" /> {t('Tap for your angle')}
                        </div>
                      </div>
                    </div>

                    {/* BACK — your angle (your voice) */}
                    <div className="hs-face hs-back" style={{ background: '#221d17' }}>
                      <div style={{ height: 7, background: accent }} />
                      <div className="flex flex-col h-full px-7 sm:px-9 pt-5 pb-5" style={{ height: 'calc(100% - 7px)' }}>
                        <span style={{ fontFamily: 'Caveat, cursive', fontSize: 25, fontWeight: 700, color: accent, lineHeight: 1 }}>
                          {t('Your angle')}
                        </span>
                        <div className="flex-1 flex items-center">
                          <p className="text-[15px] sm:text-base" style={{ color: '#ece6da', lineHeight: 1.5 }}>{q.angle || t('Lead with a specific story from your résumé, then tie it back to what this role needs.')}</p>
                        </div>
                        {q.probe && (
                          <p className="text-[11px]" style={{ color: '#9b9384' }}>
                            <span className="uppercase font-bold" style={{ letterSpacing: '0.1em', color: '#b8af9f' }}>{t('Really asking')}:</span> {q.probe}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button onClick={() => go(1)} aria-label={t('Next')}
                className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:opacity-80"
                style={{ background: 'rgba(255,255,255,0.07)', color: '#e8e2d6' }}>
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Counter + dots */}
            <div className="flex flex-col items-center gap-2 mt-7">
              <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-xs">
                {shown.map((_, i) => (
                  <button key={i} onClick={() => { setIndex(i); setFlipped(false) }} aria-label={`${t('Question')} ${i + 1}`}
                    className="rounded-full transition-all"
                    style={{ width: i === index ? '18px' : '7px', height: '7px', background: i === index ? '#f5d90a' : 'rgba(255,255,255,0.2)' }} />
                ))}
              </div>
              <span className="text-[11px]" style={{ color: '#8c8475' }}>{index + 1} / {total} · {t('← → to move · space to flip')}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
