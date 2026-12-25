import type { HTMLAttributes } from 'svelte/elements'
import type { CurrencyPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

type Options = Omit<CurrencyPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CurrencyPickerProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
}

export { default as CurrencyPicker } from './CurrencyPicker.svelte'
export type { CurrencyPickerItem, CurrencyPickerLabels } from '@umstack/core'
