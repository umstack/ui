import type { Snippet } from 'svelte'
import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { RepeatableRowsOptions, RepeatableRowValues, RepeatableRowView } from '@umstack/core'

type FieldOptions = Omit<RepeatableRowsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RepeatableRowsProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: RepeatableRowValues[]) => void
  /** Content of each row instead of the controls made from `fields`. Spread `repeatableControl(row, name)` on its controls. */
  renderRow?: Snippet<[RepeatableRowView]>
}

export { default as RepeatableRows } from './RepeatableRows.svelte'
export type { RepeatableField, RepeatableRowsLabels, RepeatableRowValues, RepeatableRowView } from '@umstack/core'
