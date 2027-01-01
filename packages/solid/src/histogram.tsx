import { merge, omit } from 'solid-js'
import { histogramView } from '@umstack/core'
import type { HistogramOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/histogram'

export type HistogramProps = HistogramOptions & ShapeFigureProps

/** Frequency or density histogram of continuous numeric observations. */
export function Histogram(props: HistogramProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'values', 'bins', 'binEdges', 'min', 'max', 'density', 'color', 'height')
  return <ChartShapeFrame create={(id, width, zoom) => histogramView(options, id, width, zoom)} rest={rest} />
}

export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'
