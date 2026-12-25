import type { Ref } from 'react'
import { countryPickerConfig } from '@umstack/core'
import type { AccessibilityProps, CountryPickerOptions, InputVariant, Radius, Size } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import '@umstack/core/css/country-picker'

export type { CountryPickerItem, CountryPickerLabels } from '@umstack/core'

export interface CountryPickerProps
  extends AccessibilityProps, Omit<CountryPickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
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

export function CountryPicker({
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
}: CountryPickerProps) {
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
      config={countryPickerConfig}
      options={options}
    />
  )
}
