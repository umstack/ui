import { sunburstChartView } from '@umstack/core'
import type { ChartExportFormat, SunburstChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/sunburst-chart'

export interface SunburstChartProps extends SunburstChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
export function SunburstChart(props: SunburstChartProps) {
  const { items, maxDepth, size, hideTotal, i18n: propI18n, onExport, ...rest } = props
  const contextI18n = useI18n()
  const i18n = propI18n ?? contextI18n
  const options = { ...props, i18n, locale: props.locale ?? i18n.locale }
  return <ChartShapeFrame options={options} create={sunburstChartView} rest={rest} onExport={onExport} />
}

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'
