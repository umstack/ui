import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { UkrainianNameFieldOptions, UkrainianNameValue } from '@umstack/core'

type FieldOptions = Omit<UkrainianNameFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface UkrainianNameFieldProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: UkrainianNameValue) => void
}

export { default as UkrainianNameField } from './UkrainianNameField.svelte'
export type { UkrainianNameFieldLabels, UkrainianNameValue } from '@umstack/core'
