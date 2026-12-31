import type { Handle } from '@remix-run/component'
import { histogramView } from '@umstack/core'
import type { HistogramOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/histogram'

export interface HistogramProps extends HistogramOptions, ShapeFigureProps {}

/** Frequency or density histogram of continuous numeric observations. */
export function Histogram(handle: Handle<HistogramProps>) {
  return chartShape(handle, histogramView)
}

export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'
