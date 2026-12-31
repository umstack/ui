import type { Handle } from '@remix-run/component'
import { gaugeView } from '@umstack/core'
import type { GaugeOptions } from '@umstack/core'
import { chartShape, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/gauge'

export interface GaugeProps extends GaugeOptions, ShapeFigureProps {}

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
export function Gauge(handle: Handle<GaugeProps>) {
  return chartShape(handle, gaugeView)
}

export type { GaugeOptions, GaugeZone } from '@umstack/core'
