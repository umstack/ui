import type { Handle, MixValue } from '@remix-run/component'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function PivotTable(handle: Handle<PivotTableProps>) {
  const render = useView(handle, PivotTableController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('pivot-table', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
