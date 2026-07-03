import { useState } from 'react'
import { Sparkles, ArrowRight, X } from 'lucide-react'
import { useLang } from '../i18n.jsx'

// Slim, dismissible banner shown when the active analysis is the built-in sample.
export function SampleBanner({ onStart }) {
  const [dismissed, setDismissed] = useState(false)
  const { t } = useLang()
  if (dismissed) return null

  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-4 py-2.5"
      style={{ background: 'var(--bg-tint)', border: '1px solid var(--border-tint)' }}
    >
      <span
        className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider"
        style={{ background: '#fbbf24', color: '#2c1f14', letterSpacing: '0.1em' }}
      >
        <Sparkles className="w-3 h-3" /> {t('Sample')}
      </span>
      {/* On mobile the copy drops to its own full-width row so it never gets
          crushed into a one-word column between the chip and the buttons. */}
      <p className="text-sm order-last sm:order-none basis-full sm:basis-0 sm:flex-1 min-w-0" style={{ color: 'var(--text-tint)' }}>
        {t("You're viewing a sample analysis so you can explore everything.")}{' '}
        <span className="hidden sm:inline">{t("When you're ready, run one on your own job + resume.")}</span>
      </p>
      <button
        onClick={onStart}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all hover:opacity-90 ml-auto sm:ml-0"
        style={{ background: '#92400e', color: '#fef9ec' }}
      >
        {t('New Analysis')} <ArrowRight className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={() => setDismissed(true)}
        aria-label={t('Dismiss sample notice')}
        className="shrink-0 transition-opacity hover:opacity-100"
        style={{ color: 'var(--text-tint)', opacity: 0.5 }}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

// Tiny amber "Sample" tag for list rows (e.g. the analysis picker).
export function SampleChip() {
  const { t } = useLang()
  return (
    <span
      className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
      style={{ background: '#fbbf24', color: '#2c1f14', letterSpacing: '0.08em' }}
    >
      <Sparkles className="w-2.5 h-2.5" /> {t('Sample')}
    </span>
  )
}

// Subtle diagonal "SAMPLE" stamp for layering inside a positioned (relative) card.
export function SampleStamp() {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
      style={{ borderRadius: 'inherit' }}
      aria-hidden="true"
    >
      <span
        style={{
          fontFamily: 'Caveat, cursive',
          fontSize: 'clamp(80px, 16vw, 200px)',
          fontWeight: 700,
          color: 'var(--text-primary)',
          opacity: 0.05,
          transform: 'rotate(-18deg)',
          letterSpacing: '0.1em',
          whiteSpace: 'nowrap',
        }}
      >
        SAMPLE
      </span>
    </div>
  )
}
