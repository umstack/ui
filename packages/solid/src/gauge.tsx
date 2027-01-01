import { merge, omit } from 'solid-js'
import { gaugeView } from '@umstack/core'
import type { GaugeOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import { useI18n } from './i18n.js'
import '@umstack/core/css/gauge'

export type GaugeProps = GaugeOptions & ShapeFigureProps

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
export function Gauge(props: GaugeProps) {
  const contextI18n = useI18n()
  const options = merge(props, { get i18n() { return props.i18n ?? contextI18n() } })
  const rest = omit(props, 'value', 'min', 'max', 'unit', 'target', 'targetLabel', 'zones', 'color', 'size', 'startAngle', 'endAngle')
  return <ChartShapeFrame create={id => gaugeView(options, id)} rest={rest} />
}

export type { GaugeOptions, GaugeZone } from '@umstack/core'
