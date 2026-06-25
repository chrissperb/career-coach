import React from 'react'

/** Warm text field / textarea. `lined` gives the notebook-ruled handwritten look. */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement & HTMLTextAreaElement> {
  /** Render a textarea instead of a single-line input. */
  multiline?: boolean
  /** Notebook-ruled lines + Caveat face — the "your notes" treatment. */
  lined?: boolean
  /** Rows for the textarea. Default 4. */
  rows?: number
  /** Icon node rendered inside, before the field. */
  leftIcon?: React.ReactNode
}

export function Input(props: InputProps): JSX.Element
