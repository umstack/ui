import type { HTMLAttributes } from 'svelte/elements'
import type { EmojiPickerOptions, EmojiSkinTone, InputVariant, Radius, Size } from '@umstack/core'

type Options = Omit<EmojiPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface EmojiPickerProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onRecentChange?: (recent: string[]) => void
  onSkinToneChange?: (tone: EmojiSkinTone) => void
}

export { default as EmojiPicker } from './EmojiPicker.svelte'
export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiSkinTone } from '@umstack/core'
