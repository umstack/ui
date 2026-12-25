import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotTableOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/pivot-table'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

export interface PivotTableProps extends PivotTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function PivotTable(handle: Handle<PivotTableProps>) {
  const contextI18n = useI18n(handle)
  const options = () => ({ ...handle.props, i18n: handle.props.i18n ?? contextI18n() })
  let controller: PivotTableController | undefined
  const server = serverViewProps(new PivotTableController(null, options))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new PivotTableController(node, options)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('pivot-table', className)} aria-label={label} mix={[bind, mix]} />
  }
}
