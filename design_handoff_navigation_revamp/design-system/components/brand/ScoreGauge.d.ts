/** Threshold colour for a 0–100 score: ≥90 green · ≥70 blue · ≥50 amber · else red. */
export function gaugeColor(score: number): string

/** The signature circular "xx% match" ring — shared across Analysis & Prep Package. */
export interface ScoreGaugeProps {
  /** 0–100 match score. */
  score?: number
  /** Diameter in px. Default 144. */
  size?: number
  /** Track (unfilled ring) colour. Default var(--track). */
  track?: string
  /** Big % number colour. Default var(--text-primary). */
  textColor?: string
  /** Sub-label colour. Default var(--text-secondary). */
  subColor?: string
  /** Handwritten sub-label under the number. Default "match". */
  label?: string
}

export function ScoreGauge(props: ScoreGaugeProps): JSX.Element
