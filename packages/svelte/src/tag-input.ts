import type { HTMLAttributes } from 'svelte/elements'
import type {
  InputVariant,
  Radius,
  SemanticColor,
  Size,
  TagInputOptions,
  TagInputRejection,
} from '@umstack/core'

type FieldOptions = Omit<TagInputOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TagInputProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  name?: string
  placeholder?: string
  onValueChange?: (value: string[]) => void
  onReject?: (rejected: TagInputRejection[]) => void
}

export { default as TagInput } from './TagInput.svelte'
export type { TagInputLabels, TagInputRejection, TagInputType } from '@umstack/core'
