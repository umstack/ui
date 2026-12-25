import { omit } from 'solid-js'
import { gaugeView } from '@umstack/core'
import type { GaugeOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/gauge'

export type GaugeProps = GaugeOptions & ShapeFigureProps

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
export function Gauge(props: GaugeProps) {
  const rest = omit(props, 'value', 'min', 'max', 'unit', 'target', 'targetLabel', 'zones', 'color', 'size', 'startAngle', 'endAngle')
  return <ChartShapeFrame create={id => gaugeView(props, id)} rest={rest} onExport={props.onExport} />
}

export type { GaugeOptions, GaugeZone } from '@umstack/core'
