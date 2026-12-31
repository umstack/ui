import type { Ref } from 'react'
import { timeZonePickerConfig } from '@umstack/core'
import type { AccessibilityProps, InputVariant, Radius, Size, TimeZonePickerOptions } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import '@umstack/core/css/time-zone-picker'

export type { TimeZoneInfo, TimeZonePickerItem, TimeZonePickerLabels } from '@umstack/core'

export interface TimeZonePickerProps
  extends AccessibilityProps, Omit<TimeZonePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  name?: string
  onValueChange?: (value: string) => void
  onOpenChange?: (open: boolean) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function TimeZonePicker({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant,
  size,
  radius,
  fullWidth,
  name,
  onValueChange,
  onOpenChange,
  className,
  ref,
  ...options
}: TimeZonePickerProps) {
  return (
    <CatalogPickerField
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-describedby={ariaDescribedby}
      variant={variant}
      size={size}
      radius={radius}
      fullWidth={fullWidth}
      name={name}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
      className={className}
      ref={ref}
      config={timeZonePickerConfig}
      options={options}
    />
  )
}
