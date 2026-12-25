import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { gaugeView } from '@umstack/core'
import type { ChartColor, ChartShapeLabels, ChartValue, ChartZoomOptions, GaugeZone } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import '@umstack/core/css/gauge'

export type { GaugeOptions, GaugeZone } from '@umstack/core'

/** Arc gauge with optional named threshold zones, target marker, native meter, and data table. */
@Component({
  selector: 'um-gauge',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmGauge {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<ChartShapeLabels> | undefined>(undefined)
  readonly zoomable = input(false)
  readonly zoomOptions = input<ChartZoomOptions | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly value = input.required<ChartValue>()
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly unit = input<string | undefined>(undefined)
  readonly target = input<number | undefined>(undefined)
  readonly targetLabel = input<string | undefined>(undefined)
  readonly zones = input<readonly GaugeZone[] | undefined>(undefined)
  readonly color = input<ChartColor | undefined>(undefined)
  readonly size = input<number | undefined>(undefined)
  readonly startAngle = input<number | undefined>(undefined)
  readonly endAngle = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: 'svg' | 'png' | 'csv'; filename: string }>()

  protected readonly create = (id: string) =>
    gaugeView(readSignals({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: this.locale,
      formatValue: this.formatValue,
      labels: this.labels,
      zoomable: this.zoomable,
      zoomOptions: this.zoomOptions,
      exportable: this.exportable,
      exportFilename: this.exportFilename,
      value: this.value,
      min: this.min,
      max: this.max,
      unit: this.unit,
      target: this.target,
      targetLabel: this.targetLabel,
      zones: this.zones,
      color: this.color,
      size: this.size,
      startAngle: this.startAngle,
      endAngle: this.endAngle,
    }), id)
}
