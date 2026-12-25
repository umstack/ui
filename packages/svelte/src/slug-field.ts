import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, SlugFieldOptions } from '@umstack/core'

type FieldOptions = Omit<SlugFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SlugFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export { default as SlugField } from './SlugField.svelte'
export type { SlugFieldLabels } from '@umstack/core'
