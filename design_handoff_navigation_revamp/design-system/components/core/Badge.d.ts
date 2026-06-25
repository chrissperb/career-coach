import React from 'react'

export type BadgeTone = 'amber' | 'green' | 'blue' | 'red' | 'neutral'

/** Small uppercase status / label pill — "Pro", "SAMPLE", "EXPERT", status flags. */
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Semantic colour. Default 'amber'. */
  tone?: BadgeTone
  /** Soft tinted fill + border instead of a solid pill. Default false. */
  subtle?: boolean
  children?: React.ReactNode
}

export function Badge(props: BadgeProps): JSX.Element
