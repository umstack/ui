import type { Ref } from 'react'
import { languagePickerConfig } from '@umstack/core'
import type { AccessibilityProps, InputVariant, LanguagePickerOptions, Radius, Size } from '@umstack/core'
import { CatalogPickerField } from './catalog-picker-field.js'
import '@umstack/core/css/language-picker'

export type { LanguagePickerItem, LanguagePickerLabels } from '@umstack/core'

export interface LanguagePickerProps
  extends AccessibilityProps, Omit<LanguagePickerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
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

export function LanguagePicker({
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
}: LanguagePickerProps) {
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
      config={languagePickerConfig}
      options={options}
    />
  )
}
