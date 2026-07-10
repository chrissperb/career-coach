import { MoreHorizontal } from 'lucide-react'
import AnalysisPicker from './AnalysisPicker.jsx'

// The compact top bar for the mobile shell. One tidy row: the brand mark
// (back to journeys), the signature job picker in the middle, and a "more"
// button that opens the controls sheet. Replaces the desktop header — which
// on a phone wrapped to two lines and rendered the job picker twice — while
// leaving that desktop header entirely untouched.
export default function MobileTopBar({
  t, onBrand, onMenu,
  analyses, activeAnalysisId, onSelect, hiddenIds, onHide, onShow, sampleIds, onLanded,
}) {
  return (
    <header
      className="px-3 py-2.5 flex items-center gap-2 sticky top-0 z-40"
      style={{ background: 'var(--bg-header)', borderBottom: '2px solid var(--border-header)' }}
    >
      <button
        onClick={onBrand}
        title={t('Back to journeys')}
        aria-label={t('Back to journeys')}
        className="shrink-0 active:opacity-80"
      >
        <span
          className="cc-believe w-9 h-9 rounded flex items-center justify-center font-bold"
          style={{ background: '#fbbf24', color: '#2c1f14', fontFamily: 'Caveat, cursive', fontSize: '18px', fontWeight: 700 }}
        >
          CC
        </span>
      </button>

      {analyses.length > 0 && (
        <div className="flex-1 min-w-0" style={{ perspective: '500px' }}>
          <AnalysisPicker
            analyses={analyses}
            activeId={activeAnalysisId}
            onSelect={onSelect}
            hiddenIds={hiddenIds}
            onHide={onHide}
            onShow={onShow}
            sampleIds={sampleIds}
            onLanded={onLanded}
          />
        </div>
      )}

      <button
        onClick={onMenu}
        aria-label={t('Open menu')}
        className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full active:opacity-60"
        style={{ color: 'var(--text-header-muted)' }}
      >
        <MoreHorizontal className="w-6 h-6" />
      </button>
    </header>
  )
}
