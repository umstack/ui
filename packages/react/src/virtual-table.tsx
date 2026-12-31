import type { HTMLAttributes, Ref } from 'react'
import { cls, VirtualTableController } from '@umstack/core'
import type { VirtualTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/virtual-table'

export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'

export interface VirtualTableProps extends VirtualTableOptions, Omit<HTMLAttributes<HTMLElement>, keyof VirtualTableOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

export function VirtualTable(props: VirtualTableProps) {
  const {
    columns, rows, rowCount, rowKey, rowHeight, maxHeight, sort, defaultSort, manualSort, selectionMode,
    selectedKeys, defaultSelectedKeys, disabledKeys, stickyFirstColumn, striped, compact, loading,
    rowActions, locale, label, labels, i18n, onSortChange, onSelectionChange, onRowAction, onRangeChange,
    className, ref, ...rest
  } = props
  const view = useView(props, ref, VirtualTableController)

  return <section aria-label={label} {...rest} {...view} className={cls('table-root virtual-table', className)} />
}
