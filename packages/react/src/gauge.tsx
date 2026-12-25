import { gaugeView } from '@umstack/core'
import type { ChartExportFormat, GaugeOptions } from '@umstack/core'
import { ChartShapeFrame, type ShapeFigureProps } from './chart-shape-frame.js'
import '@umstack/core/css/gauge'

export interface GaugeProps extends GaugeOptions, ShapeFigureProps {
  onExport?: (format: ChartExportFormat, filename: string) => void
}

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
export function Gauge(props: GaugeProps) {
  const { value, min, max, unit, target, targetLabel, zones, color, size, startAngle, endAngle, onExport, ...rest } = props
  return <ChartShapeFrame options={props} create={gaugeView} rest={rest} onExport={onExport} />
}

export type { GaugeOptions, GaugeZone } from '@umstack/core'
