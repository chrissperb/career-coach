/** 1–5 score config: label, dot colour, chip tint. */
export function getScoreConfig(score: number): {
  label: string; dot: string; chipBg: string; chipText: string; chipBorder: string
}

/** Fit-verdict chip — tinted pill + coloured dot + label for a 1–5 score. */
export interface ScoreBadgeProps {
  /** 1 (Gap) – 5 (Exceptional). Default 3. */
  score?: number
  style?: React.CSSProperties
}
export function ScoreBadge(props: ScoreBadgeProps): JSX.Element

/** The 5-dot score bar; `interactive` makes dots clickable. */
export interface ScoreDotsProps {
  /** 1–5 filled dots. Default 3. */
  score?: number
  /** Allow clicking a dot to set the score. */
  interactive?: boolean
  /** Called with the new 1–5 value when a dot is clicked. */
  onChange?: (score: number) => void
  style?: React.CSSProperties
}
export function ScoreDots(props: ScoreDotsProps): JSX.Element
