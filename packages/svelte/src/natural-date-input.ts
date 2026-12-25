import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, NaturalDateInputOptions, Radius, SemanticColor, Size } from '@umstack/core'

type FieldOptions = Omit<NaturalDateInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface NaturalDateInputProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** Form field name that receives the accepted ISO date (`YYYY-MM-DD`). */
  name?: string
  placeholder?: string
  /** Called with the accepted ISO date (`YYYY-MM-DD`), or `''` when cleared. */
  onValueChange?: (value: string) => void
}

export { default as NaturalDateInput } from './NaturalDateInput.svelte'
export type { NaturalDateInputLabels } from '@umstack/core'
