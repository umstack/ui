import type { HTMLAttributes } from 'svelte/elements'
import type { RepeatRuleOptions, SemanticColor } from '@umstack/core'

type FieldOptions = Omit<RepeatRuleOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface RepeatRuleProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  color?: SemanticColor
  name?: string
  onValueChange?: (value: string) => void
}

export { default as RepeatRule } from './RepeatRule.svelte'
export type { RepeatRuleLabels } from '@umstack/core'
