import { omit } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { VirtualTableController } from '@umstack/core'
import type { VirtualTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/virtual-table'

export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'

export interface VirtualTableProps extends VirtualTableOptions, Omit<JSX.HTMLAttributes<HTMLElement>, keyof VirtualTableOptions | 'children' | 'ref'> {
  ref?: (element: HTMLElement) => void
}

export function VirtualTable(props: VirtualTableProps) {
  const rest = omit(props,
    'columns', 'rows', 'rowCount', 'rowKey', 'rowHeight', 'maxHeight', 'sort', 'defaultSort', 'manualSort',
    'selectionMode', 'selectedKeys', 'defaultSelectedKeys', 'disabledKeys', 'stickyFirstColumn', 'striped',
    'compact', 'loading', 'rowActions', 'locale', 'label', 'labels', 'i18n', 'onSortChange',
    'onSelectionChange', 'onRowAction', 'onRangeChange', 'class', 'ref')
  const view = useView(
    props,
    () => [
      props.columns, props.rows, props.rowCount, props.rowKey, props.rowHeight, props.maxHeight, props.sort,
      props.manualSort, props.selectionMode, props.selectedKeys, props.disabledKeys, props.stickyFirstColumn,
      props.striped, props.compact, props.loading, props.rowActions, props.locale, props.label, props.labels,
    ],
    VirtualTableController,
  )

  return (
    <section aria-label={props.label} {...rest} {...view.attributes} ref={view.ref} class={['table-root virtual-table', props.class]}>
      {view.children()}
    </section>
  )
}
