import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, PasswordFieldOptions } from '@umstack/core'

type FieldOptions = Omit<PasswordFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface PasswordFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  name?: string
  placeholder?: string
  onValueChange?: (value: string) => void
}

export { default as PasswordField } from './PasswordField.svelte'
export type { PasswordFieldLabels, PasswordPurpose, PasswordRule } from '@umstack/core'
