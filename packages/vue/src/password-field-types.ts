import type { InputVariant, PasswordFieldOptions } from '@umstack/core'

export interface PasswordFieldProps extends PasswordFieldOptions {
  variant?: InputVariant
  name?: string
  placeholder?: string
}
