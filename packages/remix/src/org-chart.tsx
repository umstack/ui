import type { Handle, MixValue } from '@remix-run/component'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartOptions } from '@umstack/core'
import { useView } from './use-view.js'
import '@umstack/core/css/org-chart'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'

export interface OrgChartProps extends OrgChartOptions {
  id?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function OrgChart(handle: Handle<OrgChartProps>) {
  const render = useView(handle, OrgChartController)

  return () => {
    const { id, label, class: className, mix } = handle.props
    const { attributes, content, bind } = render()
    return <section id={id} class={cls('org-chart', className)} aria-label={label} {...attributes} mix={[bind, mix]}>{content}</section>
  }
}
