import React from 'react'

export type PostitCategory = 'responsibility' | 'required' | 'preferred' | 'role'

/** The signature assessment post-it: tilted sticky note, adhesive strip, score dots, notes. */
export interface PostitCardProps {
  /** Category → colour theme + stamped label. Default 'responsibility' (yellow). */
  category?: PostitCategory
  /** Card heading (the responsibility / qualification). */
  title?: string
  /** 1–5 fit score (drives the chip + dots). Default 3. */
  score?: number
  /** Résumé evidence lines ("From your resume"); first 2 shown until expanded. */
  resumeExamples?: string[]
  /** Initial handwritten note text. */
  notes?: string
  /** Start expanded (shows description + talking points + all evidence). */
  defaultExpanded?: boolean
  /** Full description, shown when expanded. */
  description?: string
  /** Interview talking points, shown when expanded. */
  talkingPoints?: string[]
  /** Called with the new 1–5 value when a score dot is clicked. */
  onScoreChange?: (score: number) => void
  /** Seed for the deterministic hand tilt (defaults to title). */
  seed?: string | number
  style?: React.CSSProperties
}

export function PostitCard(props: PostitCardProps): JSX.Element
