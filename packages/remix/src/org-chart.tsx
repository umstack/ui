import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { serverViewProps } from './server-view.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function OrgChart(handle: Handle<OrgChartProps>) {
  let controller: OrgChartController | undefined
  const server = serverViewProps(new OrgChartController(null, () => handle.props))
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new OrgChartController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section {...server} id={id} class={cls('org-chart', className)} aria-label={label} mix={[bind, mix]} />
  }
}
