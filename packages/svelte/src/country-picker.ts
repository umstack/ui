import type { HTMLAttributes } from 'svelte/elements'
import type { CountryPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

type Options = Omit<CountryPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CountryPickerProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
}

export { default as CountryPicker } from './CountryPicker.svelte'
export type { CountryPickerItem, CountryPickerLabels } from '@umstack/core'
