import type { InputVariant, SlugFieldOptions } from '@umstack/core'

export interface SlugFieldProps extends SlugFieldOptions {
  variant?: InputVariant
  name?: string
  placeholder?: string
}
