import { useLang } from '../i18n.jsx'

const SCORE_CONFIG = {
  5: { label: 'Exceptional', bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-300', dot: 'bg-emerald-500', emptyDot: 'bg-stone-300' },
  4: { label: 'Strong',      bg: 'bg-sky-100',     text: 'text-sky-800',     border: 'border-sky-300',     dot: 'bg-sky-500',     emptyDot: 'bg-stone-300' },
  3: { label: 'Partial',     bg: 'bg-amber-100',   text: 'text-amber-800',   border: 'border-amber-300',   dot: 'bg-amber-500',   emptyDot: 'bg-stone-300' },
  2: { label: 'Limited',     bg: 'bg-orange-100',  text: 'text-orange-800',  border: 'border-orange-300',  dot: 'bg-orange-500',  emptyDot: 'bg-stone-300' },
  1: { label: 'Gap',         bg: 'bg-red-100',     text: 'text-red-800',     border: 'border-red-300',     dot: 'bg-red-500',     emptyDot: 'bg-stone-300' },
}

export function getScoreConfig(score) {
  return SCORE_CONFIG[score] || SCORE_CONFIG[3]
}

export default function ScoreBadge({ score }) {
  const { t } = useLang()
  const cfg = getScoreConfig(score)
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {t(cfg.label)}
    </span>
  )
}

export function ScoreDots({ score, interactive, onChange }) {
  const { t } = useLang()
  const cfg = getScoreConfig(score)
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= score
        return (
          <button
            key={i}
            onClick={() => interactive && onChange?.(i)}
            className={`score-dot ${filled ? cfg.dot : cfg.emptyDot} ${interactive ? 'cursor-pointer hover:scale-125' : 'cursor-default'}`}
            title={interactive ? t('Set score to {n}', { n: i }) : undefined}
          />
        )
      })}
    </div>
  )
}
