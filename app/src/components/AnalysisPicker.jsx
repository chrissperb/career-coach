import { useState, useMemo, useRef } from 'react'
import { ChevronDown, Check, EyeOff, Eye, RotateCcw } from 'lucide-react'
import CompanyLogo from './CompanyLogo.jsx'
import { SampleChip } from './SampleWatermark.jsx'
import { useLang } from '../i18n.jsx'
import { overallScore, scoreBand } from '../lib/score.js'

function abbreviate(t = '', max = 42) {
  const s = (t || '').trim()
  if (s.length <= max) return s
  return s.slice(0, max - 1).replace(/\s+\S*$/, '').trim() + '…'
}

// Compact, color-coded match-score chip so the best-fit roles read at a glance.
function ScoreChip({ pct, size = 'sm' }) {
  if (pct == null) return null
  const band = scoreBand(pct)
  const pad = size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
  return (
    <span className={`shrink-0 rounded-full font-bold tabular-nums ${pad}`} style={{ color: band.fg, background: band.bg }}>
      {pct}%
    </span>
  )
}

// iOS-style swipeable row. `action.side` decides the gesture:
//   'right' → swipe LEFT reveals the action on the right (Hide)
//   'left'  → swipe RIGHT reveals the action on the left  (Show)
// A genuine tap (no drag) selects; pointer-drag works on touch + mouse.
const REVEAL = 80
function SwipeRow({ onSelect, action, dimmed, active, children }) {
  const [dx, setDx] = useState(0)
  const dragging = useRef(false)
  const startX = useRef(0)
  const moved = useRef(false)
  const openRef = useRef(false)
  const dir = action.side === 'left' ? 1 : -1   // slide direction when opening

  function clamp(v) { return dir > 0 ? Math.max(0, Math.min(REVEAL, v)) : Math.min(0, Math.max(-REVEAL, v)) }
  function down(e) { dragging.current = true; startX.current = e.clientX; moved.current = false }
  function move(e) {
    if (!dragging.current) return
    const delta = e.clientX - startX.current
    if (Math.abs(delta) > 5) moved.current = true
    setDx(clamp((openRef.current ? dir * REVEAL : 0) + delta))
  }
  function up() {
    if (!dragging.current) return
    dragging.current = false
    if (!moved.current) {                 // a tap, not a swipe
      if (openRef.current) { openRef.current = false; setDx(0) }
      else onSelect?.()
      return
    }
    const open = dir > 0 ? dx > REVEAL / 2 : dx < -REVEAL / 2
    openRef.current = open
    setDx(open ? dir * REVEAL : 0)
  }

  const Icon = action.icon
  return (
    <div className="relative overflow-hidden" style={{ borderRadius: 'var(--radius-lg)' }}>
      {/* Action behind the row, on the side the gesture reveals */}
      <button
        type="button" tabIndex={-1}
        onClick={(e) => { e.stopPropagation(); action.onAction() }}
        className={`absolute inset-y-0 ${action.side === 'left' ? 'left-0' : 'right-0'} flex flex-col items-center justify-center`}
        style={{ width: REVEAL, background: action.bg, color: '#fff' }}
        aria-label={action.label}
      >
        <Icon style={{ width: 16, height: 16 }} />
        <span style={{ fontSize: 10, fontWeight: 600, marginTop: 2 }}>{action.label}</span>
      </button>
      {/* Sliding content (opaque bg covers the action when closed; a translucent
          overlay greys it out without exposing the action behind it) */}
      <div
        role="button" tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.() } }}
        className="relative w-full flex items-center gap-3 px-2.5 py-2 text-left"
        style={{
          transform: `translateX(${dx}px)`,
          transition: dragging.current ? 'none' : 'transform 0.2s var(--ease-out)',
          touchAction: 'pan-y', cursor: 'pointer',
          background: active ? 'var(--bg-tint)' : 'var(--bg-card)',
        }}
      >
        {children}
        {dimmed && <span className="absolute inset-0 pointer-events-none" style={{ background: 'var(--bg-card)', opacity: 0.5 }} />}
      </div>
    </div>
  )
}

// Row content shared by visible + hidden lists.
function RowBody({ a, isActive, isSample }) {
  const am = a.metadata || {}
  return (
    <>
      <CompanyLogo company={am.company} siteUrl={am.jobUrl} size={36} radius={9} />
      <span className="flex flex-col min-w-0 flex-1">
        <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{abbreviate(am.jobTitle, 36)}</span>
        <span className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
          {am.candidateName}{am.company ? ` · ${am.company}` : ''}
        </span>
      </span>
      {isSample && <SampleChip />}
      <ScoreChip pct={overallScore(a)} size="md" />
      {isActive && <Check className="w-4 h-4 shrink-0" style={{ color: '#16a34a' }} />}
    </>
  )
}

// Logo + job title (primary) with the candidate · company underneath — a richer
// replacement for the native <select> so the switcher reads at a glance.
export default function AnalysisPicker({ analyses, activeId, onSelect, hiddenIds = [], onHide, onShow, sampleIds, onLanded }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const active = analyses.find(a => a.id === activeId) || analyses[0]
  // Group by company (A→Z) so multiple roles at the same firm read in sequence;
  // within a company, best-fit first. Unnamed companies sort to the end.
  const ranked = useMemo(() => {
    const company = a => (a.metadata?.company || '').trim().toLowerCase()
    return [...analyses].sort((a, b) => {
      const ca = company(a), cb = company(b)
      if (ca !== cb) {
        if (!ca) return 1
        if (!cb) return -1
        return ca.localeCompare(cb)
      }
      return (overallScore(b) ?? -1) - (overallScore(a) ?? -1)
    })
  }, [analyses])
  if (!active) return null

  const m = active.metadata || {}
  const visible = ranked.filter(a => !hiddenIds.includes(a.id))
  const hidden = ranked.filter(a => hiddenIds.includes(a.id))

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title={t('Switch analysis')}
        className="flex items-center gap-2.5 rounded-lg pl-2 pr-2.5 py-1.5 transition-colors hover:opacity-90"
        style={{ background: 'var(--bg-header-nav)', border: '1px solid var(--border-header)', width: 'min(420px, 38vw)', minWidth: '240px' }}
      >
        <CompanyLogo company={m.company} siteUrl={m.jobUrl} size={30} />
        <span className="flex flex-col min-w-0 text-left leading-tight flex-1">
          <span className="text-sm font-semibold truncate" style={{ color: '#fef9ec' }}>{abbreviate(m.jobTitle, 40)}</span>
          <span className="text-[11px] truncate" style={{ color: 'var(--text-header-muted)' }}>
            {m.candidateName}{m.company ? ` · ${m.company}` : ''}
          </span>
        </span>
        <ScoreChip pct={overallScore(active)} />
        <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--text-header-muted)' }} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 mt-1.5 w-[420px] max-w-[90vw] max-h-[70vh] overflow-y-auto rounded-xl shadow-2xl z-50 p-1.5 space-y-0.5"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-card)' }}
          >
            {visible.map(a => {
              const isActive = a.id === active.id
              return (
                <SwipeRow
                  key={a.id}
                  active={isActive}
                  onSelect={() => { onSelect(a.id); setOpen(false) }}
                  action={{ side: 'right', icon: EyeOff, label: t('Hide'), bg: 'var(--data-red)', onAction: () => onHide?.(a.id) }}
                >
                  <RowBody a={a} isActive={isActive} isSample={sampleIds?.has(a.id)} />
                </SwipeRow>
              )
            })}

            {/* Pay it forward — one celebratory row under the ranked list. */}
            {onLanded && (
              <button
                onClick={() => { setOpen(false); onLanded(active.id) }}
                className="w-full hover:opacity-90 transition-opacity"
                style={{ marginTop: 4, padding: '11px 10px', border: 'none', borderTop: '1px dashed var(--border-card)', background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-display)', fontSize: 16.5, color: 'var(--accent-hover)' }}
              >
                🎉 {t('landed one of these? tell the coach')}
              </button>
            )}

            {/* Set-aside drawer: tap to reveal the ones you'll get to later. */}
            {hidden.length > 0 && (
              <>
                <button
                  onClick={() => setShowHidden(s => !s)}
                  className="w-full flex items-center justify-center gap-2 mt-1 px-2.5 py-2.5 rounded-lg hover:opacity-90 transition-opacity"
                  style={{ color: 'var(--accent)', borderTop: '1px dashed var(--border-card)', fontFamily: 'var(--font-display)', fontSize: 16 }}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {t("I'll get them next time")} ({hidden.length})
                  <ChevronDown className="w-3.5 h-3.5" style={{ transition: 'transform 0.2s var(--ease-out)', transform: showHidden ? 'rotate(180deg)' : 'none' }} />
                </button>

                {showHidden && (
                  <>
                    <p className="text-center" style={{ fontSize: 11, color: 'var(--text-muted)', margin: '0 0 4px' }}>{t('Swipe right to bring one back')}</p>
                    {hidden.map(a => (
                      <SwipeRow
                        key={a.id}
                        dimmed
                        action={{ side: 'left', icon: Eye, label: t('Show'), bg: 'var(--data-green)', onAction: () => onShow?.(a.id) }}
                      >
                        <RowBody a={a} isActive={false} isSample={sampleIds?.has(a.id)} />
                      </SwipeRow>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
