import React from 'react'

/** The Prep Package landing card — a manila folder that opens on hover, with the "Special Delivery" stamp. */
export interface ManilaCardProps {
  /** Folder title (Caveat). Default "Prep Package". */
  title?: string
  /** One-line subtitle on the cover. */
  subtitle?: string
  /** Click handler — opens the dossier flow. */
  onClick?: () => void
  style?: React.CSSProperties
}

export function ManilaCard(props: ManilaCardProps): JSX.Element
