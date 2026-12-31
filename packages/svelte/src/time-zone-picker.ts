import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, Radius, Size, TimeZonePickerOptions } from '@umstack/core'

type Options = Omit<TimeZonePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TimeZonePickerProps
  extends Options, Omit<HTMLAttributes<HTMLDivElement>, 'children' | keyof Options> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
}

export { default as TimeZonePicker } from './TimeZonePicker.svelte'
export type { TimeZoneInfo, TimeZonePickerItem, TimeZonePickerLabels } from '@umstack/core'
