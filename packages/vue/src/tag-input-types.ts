import type { InputVariant, Radius, SemanticColor, Size, TagInputOptions } from '@umstack/core'

export interface TagInputProps extends TagInputOptions {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  name?: string
  placeholder?: string
}
