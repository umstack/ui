import type { HTMLFieldsetAttributes } from 'svelte/elements'
import type { SurveyGridOptions } from '@umstack/core'

type FieldOptions = Omit<SurveyGridOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface SurveyGridProps
  extends FieldOptions, Omit<HTMLFieldsetAttributes, 'children' | keyof FieldOptions> {
  onValueChange?: (value: Record<string, string>) => void
}

export { default as SurveyGrid } from './SurveyGrid.svelte'
export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption } from '@umstack/core'
