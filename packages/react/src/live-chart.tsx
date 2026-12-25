import { liveChartView } from '@umstack/core'
import type { LiveChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/live-chart'

export interface LiveChartProps extends LiveChartOptions, ShapeFigureProps {
  onPausedChange?: (paused: boolean) => void
  onExport?: (format: 'svg' | 'png' | 'csv', filename: string) => void
}

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
export function LiveChart(props: LiveChartProps) {
  const {
    categories, series, windowSize, yMin, yMax, domainPadding, shrinkRate, zeroBaseline,
    paused, pendingCount, gutterWidth, height, onPausedChange, onExport, ...rest
  } = props
  return (
    <ChartShapeFrame
      options={props}
      create={liveChartView}
      rest={rest}
      paused={paused}
      onPausedChange={onPausedChange}
      onExport={onExport}
    />
  )
}

export type { LiveChartOptions } from '@umstack/core'
