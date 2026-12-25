import type { HTMLAttributes } from 'svelte/elements'
import type { ConsentFieldOptions, ConsentRecord } from '@umstack/core'

type FieldOptions = Omit<ConsentFieldOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ConsentFieldProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  onConsentChange?: (record: ConsentRecord) => void
}

export { default as ConsentField } from './ConsentField.svelte'
export type { ConsentFieldLabels, ConsentRecord } from '@umstack/core'
