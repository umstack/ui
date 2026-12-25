import '@umstack/core/css/gantt-chart'
import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, GanttChartController } from '@umstack/core'
import type { GanttChartOptions } from '@umstack/core'

export { updateGanttTask } from '@umstack/core'
export type {
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
} from '@umstack/core'

export interface GanttChartProps extends GanttChartOptions {
  id?: string
  'aria-label'?: string
  class?: string
  mix?: MixValue<HTMLElement>
}

export function GanttChart(handle: Handle<GanttChartProps>) {
  let controller: GanttChartController | undefined
  const bind = ref((node: HTMLElement, signal: AbortSignal) => {
    const current = controller = new GanttChartController(node, () => handle.props)
    current.connect()
    signal.addEventListener('abort', () => { current.disconnect(); controller = undefined }, { once: true })
  })

  return () => {
    const { id, label, 'aria-label': ariaLabel, class: className, mix } = handle.props
    handle.queueTask(() => controller?.sync())
    return <section id={id} class={cls('gantt-chart', className)} aria-label={ariaLabel ?? label} mix={[bind, mix]} />
  }
}
