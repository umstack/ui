import { histogramView } from '@umstack/core'
import type { ChartExportFormat, HistogramOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/histogram'

export interface HistogramProps extends HistogramOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Frequency or density histogram of continuous numeric observations. */
export function Histogram(props: HistogramProps) {
  const { values, bins, binEdges, min, max, density, color, height, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={histogramView} rest={rest} onExport={onExport} />
}

export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'
