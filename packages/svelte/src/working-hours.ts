import type { HTMLAttributes } from 'svelte/elements'
import type { WorkingHoursOptions, WorkingHoursSchedule } from '@umstack/core'

type FieldOptions = Omit<WorkingHoursOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface WorkingHoursProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'color' | 'role' | keyof FieldOptions> {
  name?: string
  onValueChange?: (value: WorkingHoursSchedule) => void
}

export { default as WorkingHours } from './WorkingHours.svelte'
export type { WorkingHoursLabels, WorkingHoursSchedule } from '@umstack/core'
