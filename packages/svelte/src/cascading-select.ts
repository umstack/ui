import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { CascadingSelectOptions } from '@umstack/core'

type FieldOptions = Omit<CascadingSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CascadingSelectProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: string[]) => void
}

export { default as CascadingSelect } from './CascadingSelect.svelte'
export type { CascadingSelectLabels, CascadingSelectLevel, CascadingSelectOption } from '@umstack/core'
