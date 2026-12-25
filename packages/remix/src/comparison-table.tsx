import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, ComparisonTableController } from '@umstack/core'
import type { ComparisonTableOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import '@umstack/core/css/comparison-table'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

export interface ComparisonTableProps extends ComparisonTableOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function ComparisonTable(handle: Handle<ComparisonTableProps>) {
  let controller: ComparisonTableController | undefined
  const server = serverViewProps(new ComparisonTableController(null, () => handle.props))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new ComparisonTableController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('comparison-table', className)} aria-label={label} mix={[bind, mix]} />
  }
}
