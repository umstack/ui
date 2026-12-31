import type { Handle, MixValue } from '@remix-run/component'
import { cls, VirtualTableController } from '@umstack/core'
import type { VirtualTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/virtual-table'

export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'

export interface VirtualTableProps extends VirtualTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function VirtualTable(handle: Handle<VirtualTableProps>) {
  const render = useView(handle, VirtualTableController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('table-root virtual-table', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
