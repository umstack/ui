import type { HTMLAttributes } from 'svelte/elements'
import type { SemanticColor, WeekPickerOptions } from '@umstack/core'

type FieldOptions = Omit<WeekPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface WeekPickerProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
  onFocusChange?: (date: string) => void
}

export { default as WeekPicker } from './WeekPicker.svelte'
export type { WeekPickerLabels } from '@umstack/core'
