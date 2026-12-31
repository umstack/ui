import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { AddressFieldOptions, AddressValue } from '@umstack/core'

type FieldOptions = Omit<AddressFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface AddressFieldProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: AddressValue) => void
}

export { default as AddressField } from './AddressField.svelte'
export type { AddressFieldLabels, AddressValue } from '@umstack/core'
