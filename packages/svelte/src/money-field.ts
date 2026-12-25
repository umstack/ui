import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, LabelPlacement, MoneyFieldOptions, Radius, SemanticColor, Size } from '@umstack/core'

type FieldOptions = Omit<MoneyFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MoneyFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  /** Form field that receives the amount, such as `1234.50`. */
  name?: string
  /** Form field that receives the currency code. */
  currencyName?: string
  placeholder?: string
  /** Receives an exact decimal string, or an empty string while there is no readable amount. */
  onValueChange?: (value: string) => void
  onCurrencyChange?: (currency: string) => void
}

export { default as MoneyField } from './MoneyField.svelte'
export type { MoneyFieldLabels } from '@umstack/core'
