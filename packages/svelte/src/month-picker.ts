import type { HTMLAttributes } from 'svelte/elements'
import type { MonthPickerOptions, SemanticColor } from '@umstack/core'

type FieldOptions = Omit<MonthPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MonthPickerProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (value: string) => void
}

export { default as MonthPicker } from './MonthPicker.svelte'
export type { MonthPickerLabels } from '@umstack/core'
