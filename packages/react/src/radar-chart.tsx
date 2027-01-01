import { radarChartView } from '@umstack/core'
import type { ChartExportFormat, RadarChartOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/radar-chart'

export interface RadarChartProps extends RadarChartOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
export function RadarChart(props: RadarChartProps) {
  const { categories, series, min, max, hideArea, height, i18n: propI18n, onExport, ...rest } = props
  const contextI18n = useI18n()
  const i18n = propI18n ?? contextI18n
  const options = { ...props, i18n, locale: props.locale ?? i18n.locale }
  return <ChartShapeFrame options={options} create={radarChartView} rest={rest} onExport={onExport} />
}

export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'
