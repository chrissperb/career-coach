import AnalysisPicker from './AnalysisPicker.jsx'

// The compact top bar for the mobile shell. One tidy row: the brand mark
// (back to journeys) and the signature job picker, which now gets the full
// width — the controls menu moved down to the bottom bar (the Coach's Lamp),
// mirroring desktop where the top bar carries only brand + picker. Replaces the
// desktop header (which on a phone wrapped to two lines and showed the picker
// twice) while leaving that desktop header entirely untouched.
export default function MobileTopBar({
  t, onBrand,
  analyses, activeAnalysisId, onSelect, hiddenIds, onHide, onShow, sampleIds, onLanded,
}) {
  return (
    <header
      className="px-3 py-2.5 flex items-center gap-2.5 sticky top-0 z-40"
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
    </header>
  )
}
