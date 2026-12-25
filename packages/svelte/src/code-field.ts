import type { HTMLAttributes } from 'svelte/elements'
import type { CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions } from '@umstack/core'

type FieldOptions = Omit<CodeFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CodeFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  name?: string
  onValueChange?: (value: string) => void
}

export { default as CodeField } from './CodeField.svelte'
export type { CodeFieldDiagnostic, CodeFieldLabels }
