import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { ChoiceCardsOptions } from '@umstack/core'

type FieldOptions = Omit<ChoiceCardsOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ChoiceCardsProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: string[]) => void
}

export { default as ChoiceCards } from './ChoiceCards.svelte'
export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode } from '@umstack/core'
