import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { RatingOptions } from '@umstack/core'

type FieldOptions = Omit<RatingOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RatingProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: number | null) => void
}

export { default as Rating } from './Rating.svelte'
export type { RatingLabels, RatingVariant } from '@umstack/core'
