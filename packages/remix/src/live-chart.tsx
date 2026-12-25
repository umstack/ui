import type { Handle } from '@remix-run/component'
import { liveChartView } from '@umstack/core'
import type { LiveChartOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/live-chart'

export interface LiveChartProps extends LiveChartOptions, ShapeFigureProps {
  onPausedChange?: (paused: boolean) => void
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function LiveChart(handle: Handle<LiveChartProps>) {
  return chartShape(handle, liveChartView)
}

export type { LiveChartOptions } from '@umstack/core'
