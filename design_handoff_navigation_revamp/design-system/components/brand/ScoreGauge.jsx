import React from 'react'

/**
 * Career Coach — ScoreGauge
 * The signature circular "xx% match" ring, shared identically across Analysis
 * and the Prep Package. Colour is keyed to the same thresholds everywhere:
 * ≥90 green · ≥70 blue · ≥50 amber · else red.
 */
export function gaugeColor(score) {
  return score >= 90 ? '#16a34a' : score >= 70 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626'
}

export function ScoreGauge({
  score = 0,
  size = 144,
  track = 'var(--track)',
  textColor = 'var(--text-primary)',
  subColor = 'var(--text-secondary)',
  label = 'match',
}) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference
  const color = gaugeColor(score)

  return (
    <div style={{ position: 'relative', flexShrink: 0, width: size, height: size }}>
      <svg width="100%" height="100%" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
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
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: size * 0.21, fontWeight: 700, color: textColor, lineHeight: 1 }}>{score}%</span>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: size * 0.1, color: subColor }}>{label}</span>
      </div>
    </div>
  )
}
