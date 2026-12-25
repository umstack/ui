import type { InputVariant, LabelPlacement, MoneyFieldOptions, Radius, SemanticColor, Size } from '@umstack/core'

export interface MoneyFieldProps extends MoneyFieldOptions {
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
}
