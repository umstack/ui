import type { HTMLAttributes } from 'svelte/elements'
import type { ColorPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

type FieldOptions = Omit<ColorPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ColorPickerProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  placeholder?: string
  /** Receives `#rrggbb`, `#rrggbbaa` when `alpha` is on, or an empty string. */
  onValueChange?: (value: string) => void
}

export { default as ColorPicker } from './ColorPicker.svelte'
export type { ColorPickerLabels, ColorSwatch } from '@umstack/core'
