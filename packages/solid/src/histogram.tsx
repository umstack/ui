import { omit } from 'solid-js'
import { histogramView } from '@umstack/core'
import type { HistogramOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/histogram'

export type HistogramProps = HistogramOptions & ShapeFigureProps

/** Frequency or density histogram of continuous numeric observations. */
export function Histogram(props: HistogramProps) {
  const rest = omit(props, 'values', 'bins', 'binEdges', 'min', 'max', 'density', 'color', 'height')
  return <ChartShapeFrame create={(id, width, zoom) => histogramView(props, id, width, zoom)} rest={rest} onExport={props.onExport} />
}

export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'
