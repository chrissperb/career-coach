import { useLang } from '../i18n.jsx'

// Single source of truth for the match-score ring shown on the Analysis tab and
// in the Prep Package, so the score, color, and circle branding stay identical
// across screens. Colors are keyed to the same thresholds everywhere.
export function gaugeColor(score) {
  return score >= 90 ? '#16a34a' : score >= 70 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626'
}

export default function ScoreGauge({
  score,
  size = 144,
  track = 'var(--track)',
  textColor = 'var(--text-primary)',
  subColor = 'var(--text-secondary)',
}) {
  const { t } = useLang()
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const filled = (score / 100) * circumference
  const color = gaugeColor(score)

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" style={{ stroke: track }} strokeWidth="10" />
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ transition: 'stroke-dasharray 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold" style={{ color: textColor }}>{score}%</span>
        <span className="text-xs" style={{ color: subColor, fontFamily: 'Caveat, cursive', fontSize: '14px' }}>{t('match')}</span>
      </div>
    </div>
  )
}
