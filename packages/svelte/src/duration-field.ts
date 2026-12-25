import type { HTMLAttributes } from 'svelte/elements'
import type { DurationFieldOptions, InputVariant, LabelPlacement, Radius, SemanticColor, Size } from '@umstack/core'

type FieldOptions = Omit<DurationFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface DurationFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  variant?: InputVariant
  color?: SemanticColor
  size?: Size
  radius?: Radius
  labelPlacement?: LabelPlacement
  hideStepper?: boolean
  fullWidth?: boolean
  name?: string
  minutesName?: string
  onValueChange?: (value: string, minutes: number | null) => void
  onMinutesChange?: (minutes: number | null) => void
}

export { default as DurationField } from './DurationField.svelte'
export type { DurationFieldLabels } from '@umstack/core'
