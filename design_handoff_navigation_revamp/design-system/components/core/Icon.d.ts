import React from 'react'

export type IconName =
  | 'sparkles' | 'chevron-down' | 'chevron-up' | 'chevron-right' | 'arrow-right'
  | 'check' | 'x' | 'plus' | 'search' | 'copy' | 'download' | 'printer'
  | 'user' | 'users' | 'moon' | 'sun' | 'send' | 'mic' | 'globe' | 'briefcase'
  | 'map-pin' | 'calendar' | 'external-link' | 'file-text' | 'book-open'
  | 'lightbulb' | 'compass' | 'pin' | 'linkedin' | 'settings' | 'help-circle'
  | 'refresh' | 'trash' | 'loader'

/** Curated Lucide glyph set (rounded, 1.7px stroke, outline) — the house icon style. */
export interface IconProps extends React.SVGAttributes<SVGSVGElement> {
  /** Glyph name from the curated set. */
  name: IconName
  /** Pixel size (width = height). Default 20. */
  size?: number
  /** Stroke width. Default 1.7. */
  strokeWidth?: number
  /** Stroke colour. Default inherits currentColor. */
  color?: string
}

export function Icon(props: IconProps): JSX.Element | null
