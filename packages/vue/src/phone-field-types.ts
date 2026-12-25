import type { InputVariant, PhoneFieldOptions, Radius, Size } from '@umstack/core'

export interface PhoneFieldProps extends PhoneFieldOptions {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Defaults to `tel`, a full international number. */
  autoComplete?: string
}
