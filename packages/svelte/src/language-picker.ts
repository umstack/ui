import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, LanguagePickerOptions, Radius, Size } from '@umstack/core'

type Options = Omit<LanguagePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface LanguagePickerProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
}

export { default as LanguagePicker } from './LanguagePicker.svelte'
export type { LanguagePickerItem, LanguagePickerLabels } from '@umstack/core'
