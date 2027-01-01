import { merge, omit } from 'solid-js'
import { liveChartView } from '@umstack/core'
import type { LiveChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/live-chart'

export type LiveChartProps = LiveChartOptions & ShapeFigureProps & {
  onPausedChange?: (paused: boolean) => void
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function LiveChart(props: LiveChartProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(
    props,
    'categories', 'series', 'windowSize', 'yMin', 'yMax', 'domainPadding', 'shrinkRate',
    'zeroBaseline', 'paused', 'pendingCount', 'gutterWidth', 'height', 'onPausedChange',
  )
  return (
    <ChartShapeFrame
      create={(id, width, zoom, memory, paused) => liveChartView(options, id, width, zoom, memory, paused)}
      rest={rest}
      onPausedChange={props.onPausedChange}
    />
  )
}

export type { LiveChartOptions } from '@umstack/core'
