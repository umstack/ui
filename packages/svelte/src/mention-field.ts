import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, MentionFieldOptions, MentionItem, MentionMatch, Radius, Size } from '@umstack/core'

type Options = Omit<MentionFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface MentionFieldProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  mentionsName?: string
  onValueChange?: (value: string, mentions: MentionMatch[]) => void
  onSelect?: (item: MentionItem) => void
}

export { default as MentionField } from './MentionField.svelte'
export type { MentionFieldLabels, MentionItem, MentionMatch } from '@umstack/core'
