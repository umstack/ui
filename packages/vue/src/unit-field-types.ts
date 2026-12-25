import type { InputVariant, UnitFieldOptions } from '@umstack/core'

export interface UnitFieldProps extends UnitFieldOptions {
  variant?: InputVariant
  name?: string
  unitName?: string
  placeholder?: string
}
