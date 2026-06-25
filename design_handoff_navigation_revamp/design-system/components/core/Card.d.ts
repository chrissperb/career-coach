import React from 'react'

/** Basic warm surface container — soft radius, hairline border, low shadow. */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Use the callout/banner tint fill instead of the card surface. */
  tint?: boolean
  /** Padding preset. Default 'md'. */
  pad?: 'none' | 'sm' | 'md' | 'lg'
  children?: React.ReactNode
}

export function Card(props: CardProps): JSX.Element
