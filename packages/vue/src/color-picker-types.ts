import type { ColorPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

export interface ColorPickerProps extends ColorPickerOptions {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
}
