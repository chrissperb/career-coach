import React from 'react'

export interface TabItem {
  id: string
  label: string
  /** Render as the amber "Pro" tab (sparkles + amber text). */
  pro?: boolean
}

/** The header workflow tab bar — dark inset rail, solid amber active pill. */
export interface TabNavProps {
  /** Tabs in order. Defaults to Analysis · Interview Prep · + New Analysis · Pro. */
  tabs?: TabItem[]
  /** Active tab id. */
  activeId?: string
  /** Called with the clicked tab id. */
  onChange?: (id: string) => void
  style?: React.CSSProperties
}

export function TabNav(props: TabNavProps): JSX.Element
