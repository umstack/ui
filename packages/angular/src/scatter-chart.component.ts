import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { scatterChartView } from '@umstack/core'
import type { ChartExportFormat, ChartShapeLabels, ChartZoomOptions, ChartZoomViewport, ScatterSeries } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/scatter-chart'

export type { ScatterChartOptions, ScatterPoint, ScatterSeries } from '@umstack/core'

/** Two-dimensional numeric scatter plot with distinct marker shapes per series and zoom/pan support. */
@Component({
  selector: 'um-scatter-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmScatterChart {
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
  readonly series = input.required<readonly ScatterSeries[]>()
  readonly xLabel = input<string | undefined>(undefined)
  readonly yLabel = input<string | undefined>(undefined)
  readonly formatX = input<((value: number) => string) | undefined>(undefined)
  readonly formatY = input<((value: number) => string) | undefined>(undefined)
  readonly xMin = input<number | undefined>(undefined)
  readonly xMax = input<number | undefined>(undefined)
  readonly yMin = input<number | undefined>(undefined)
  readonly yMax = input<number | undefined>(undefined)
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    scatterChartView(readSignals({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: this.locale,
      formatValue: this.formatValue,
      labels: this.labels,
      i18n: this.i18n,
      zoomable: this.zoomable,
      zoomOptions: this.zoomOptions,
      exportable: this.exportable,
      exportFilename: this.exportFilename,
      series: this.series,
      xLabel: this.xLabel,
      yLabel: this.yLabel,
      formatX: this.formatX,
      formatY: this.formatY,
      xMin: this.xMin,
      xMax: this.xMax,
      yMin: this.yMin,
      yMax: this.yMax,
      height: this.height,
    }), id, width, zoom)
}
