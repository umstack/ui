import type { HTMLAttributes } from 'svelte/elements'
import type { VirtualTableOptions } from '@umstack/core'

export interface VirtualTableProps extends VirtualTableOptions, Omit<HTMLAttributes<HTMLElement>, 'children' | keyof VirtualTableOptions> {}

export { default as VirtualTable } from './VirtualTable.svelte'
export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'
