import { omit } from 'solid-js'
import { liveChartView } from '@umstack/core'
import type { LiveChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/live-chart'

export type LiveChartProps = LiveChartOptions & ShapeFigureProps & {
  onPausedChange?: (paused: boolean) => void
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function LiveChart(props: LiveChartProps) {
  const rest = omit(
    props,
    'categories', 'series', 'windowSize', 'yMin', 'yMax', 'domainPadding', 'shrinkRate',
    'zeroBaseline', 'paused', 'pendingCount', 'gutterWidth', 'height', 'onPausedChange',
  )
  return (
    <ChartShapeFrame
      create={(id, width, zoom, previousDomain) => liveChartView(props, id, width, zoom, previousDomain)}
      rest={rest}
      paused={props.paused}
      onPausedChange={props.onPausedChange}
      onExport={props.onExport}
    />
  )
}

export type { LiveChartOptions } from '@umstack/core'
