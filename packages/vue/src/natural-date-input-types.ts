import type { InputVariant, NaturalDateInputOptions, Radius, SemanticColor, Size } from '@umstack/core'

export interface NaturalDateInputProps extends NaturalDateInputOptions {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** Form field name that receives the accepted ISO date (`YYYY-MM-DD`). */
  name?: string
  placeholder?: string
}
