import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { RepeatableRowsOptions, RepeatableRowValues } from '@umstack/core'

type FieldOptions = Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RepeatableRowsProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: RepeatableRowValues[]) => void
}

export { default as RepeatableRows } from './RepeatableRows.svelte'
export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues } from '@umstack/core'
