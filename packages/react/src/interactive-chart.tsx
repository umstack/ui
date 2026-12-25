import { interactiveChartView } from '@umstack/core'
import type { ChartExportFormat, InteractiveChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/interactive-chart'

export interface InteractiveChartProps extends InteractiveChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Line, bar, area, combo, or donut chart with zoom along the categories and export as a picture or CSV. */
export function InteractiveChart(props: InteractiveChartProps) {
  const {
    type, categories, series, items, layout, stacked, size, hideTotal, height, barLayout, zeroBaseline, secondaryZeroBaseline,
    primaryAxisLabel, secondaryAxisLabel, formatSecondaryValue, min, max, secondaryMin, secondaryMax,
    targets, ranges, comparison, hideLegend, onExport, ...rest
  } = props
  return <ChartShapeFrame options={props} create={interactiveChartView} rest={rest} onExport={onExport} />
}

export type { InteractiveChartLabels, InteractiveChartOptions, InteractiveChartType } from '@umstack/core'
