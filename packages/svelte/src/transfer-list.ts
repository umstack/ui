import type { HTMLAttributes } from 'svelte/elements'
import type { TransferListOptions } from '@umstack/core'

type FieldOptions = Omit<TransferListOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface TransferListProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  /** Submits one field for each chosen value, in order. */
  name?: string
  /** Receives the chosen values in order. */
  onValueChange?: (value: string[]) => void
}

export { default as TransferList } from './TransferList.svelte'
export type { TransferListItem, TransferListLabels } from '@umstack/core'
