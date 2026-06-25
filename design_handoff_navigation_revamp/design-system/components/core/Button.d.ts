import React from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

/**
 * The house action control — amber primary CTA, warm secondary outline, or quiet ghost.
 */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual emphasis. Default 'primary'. */
  variant?: ButtonVariant
  /** Control size. Default 'md'. */
  size?: ButtonSize
  /** Disable the button (greys + blocks clicks). */
  disabled?: boolean
  /** Icon node rendered before the label. */
  leftIcon?: React.ReactNode
  /** Icon node rendered after the label. */
  rightIcon?: React.ReactNode
  children?: React.ReactNode
}

export function Button(props: ButtonProps): JSX.Element
