import React from 'react'

/** Distressed red rubber stamp — the "Special Delivery" / "Interview Dossier" motif. */
export interface StampLabelProps {
  /** Stamp text. Default "Special Delivery". */
  children?: React.ReactNode
  /** Ink colour. Default brand stamp red #b2261e. */
  color?: string
  /** Size preset. Default 'md'. */
  size?: 'sm' | 'md' | 'lg'
  /** Rotation in degrees (stamps are never quite straight). Default -8. */
  rotate?: number
  style?: React.CSSProperties
}

export function StampLabel(props: StampLabelProps): JSX.Element
