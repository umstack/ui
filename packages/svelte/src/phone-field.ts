import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, PhoneFieldOptions, Radius, Size } from '@umstack/core'

type FieldOptions = Omit<PhoneFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface PhoneFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Defaults to `tel`, a full international number. */
  autoComplete?: AutoFill
  /** Receives the international number typed so far, such as `+380671234567`, or an empty string. */
  onValueChange?: (value: string) => void
  /** Receives the ISO region code after the user picks a country or types a number from another one. */
  onCountryChange?: (country: string | undefined) => void
}

export { default as PhoneField } from './PhoneField.svelte'
export type { PhoneFieldLabels } from '@umstack/core'
