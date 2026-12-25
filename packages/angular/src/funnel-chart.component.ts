import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { funnelChartView } from '@umstack/core'
import type { ChartShapeLabels, ChartZoomOptions, FunnelStage } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import '@umstack/core/css/funnel-chart'

export type { FunnelChartOptions, FunnelStage } from '@umstack/core'

/** Process funnel chart with proportional stages, textures, step conversion, and data table. */
@Component({
  selector: 'um-funnel-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmFunnelChart {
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
  readonly stages = input.required<readonly FunnelStage[]>()
  readonly height = input<number | undefined>(undefined)
  readonly showPercentages = input(true)
  readonly chartExport = output<{ format: 'svg' | 'png' | 'csv'; filename: string }>()

  protected readonly create = (id: string, width?: number) =>
    funnelChartView(readSignals({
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
      stages: this.stages,
      height: this.height,
      showPercentages: this.showPercentages,
    }), id, width)
}
