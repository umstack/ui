import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, UnitFieldOptions } from '@umstack/core'

type FieldOptions = Omit<UnitFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface UnitFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  unitName?: string
  placeholder?: string
  onValueChange?: (value: string) => void
  onUnitChange?: (unit: string) => void
}

export { default as UnitField } from './UnitField.svelte'
export type { UnitFieldLabels, UnitOption } from '@umstack/core'
