import React from 'react'

export interface CoachLampItem {
  /** Stable key. */
  key: string
  /** Tooltip / aria label (revealed as a ribbon on hover). */
  label: string
  /** Icon node (inline SVG). Omit if using `flag`. */
  icon?: React.ReactNode
  /** Emoji flag glyph (language toggle) — used instead of `icon`. */
  flag?: string
  /** Highlight as an active/on control (amber puck). */
  active?: boolean
  /** Small corner badge text, e.g. "Pro". */
  badge?: string
  /** Icon tint when not active. */
  tint?: string
  onClick?: () => void
}

/** "The Coach's Lamp" — the precious floating genie menu (brass lamp → radial control wheel). */
export interface CoachLampProps {
  /** Control pucks, ordered bottom→top of the arc. */
  items?: CoachLampItem[]
  /** position:fixed to the viewport edge (default) vs absolute within a relative parent. */
  fixed?: boolean
  style?: React.CSSProperties
}

export function CoachLamp(props: CoachLampProps): JSX.Element
