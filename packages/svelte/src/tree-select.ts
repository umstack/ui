import type { HTMLAttributes } from 'svelte/elements'
import type { InputVariant, Radius, Size, TreeSelectOptions } from '@umstack/core'

type FieldOptions = Omit<TreeSelectOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby' | 'selectedKeys'>

export interface TreeSelectProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  selectedKeys?: string[]
  variant?: InputVariant
  size?: Size
  radius?: Radius
  fullWidth?: boolean
  /** The form receives one entry per selected key. */
  name?: string
  /** With several choices, a fully ticked parent is reported instead of its children. */
  onSelectionChange?: (keys: string[]) => void
}

export { default as TreeSelect } from './TreeSelect.svelte'
export type { TreeSelectLabels } from '@umstack/core'
