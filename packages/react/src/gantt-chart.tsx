import '@umstack/core/css/gantt-chart'
import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from 'react'
import { cls, GanttChartController } from '@umstack/core'
import type { GanttChartOptions } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'

export { updateGanttTask } from '@umstack/core'
export type {
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
} from '@umstack/core'

export interface GanttChartProps
  extends GanttChartOptions,
    Omit<HTMLAttributes<HTMLElement>, keyof GanttChartOptions | 'children' | 'dangerouslySetInnerHTML'> {
  ref?: Ref<HTMLElement>
}

const useIsomorphicLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect

export function GanttChart(props: GanttChartProps) {
  const {
    tasks, links, scale, defaultScale, onScaleChange, today,
    locale, firstDayOfWeek, label, readOnly, onSelectTask, onTaskChange, labels,
    className, 'aria-label': ariaLabel, ref, ...rest
  } = props
  const root = useRef<HTMLElement>(null)
  const latest = useRef(props)
  const controller = useRef<GanttChartController>(undefined)
  const mergedRef = useMergedRef(root, ref)

  useIsomorphicLayoutEffect(() => {
    latest.current = props
    controller.current?.sync()
  })
  useIsomorphicLayoutEffect(() => {
    const current = controller.current ??= new GanttChartController(root.current!, () => latest.current)
    current.connect()
    return () => current.disconnect()
  }, [])

  return <section aria-label={ariaLabel ?? label} {...rest} ref={mergedRef} className={cls('gantt-chart', className)} />
}
