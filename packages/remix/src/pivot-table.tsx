import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function PivotTable(handle: Handle<PivotTableProps>) {
  let controller: PivotTableController | undefined
  const server = serverViewProps(new PivotTableController(null, () => handle.props))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new PivotTableController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('pivot-table', className)} aria-label={label} mix={[bind, mix]} />
  }
}
