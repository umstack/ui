import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { histogramView } from '@umstack/core'
import type { ChartColor, ChartExportFormat, ChartShapeLabels, ChartValue, ChartZoomOptions, ChartZoomViewport, HistogramBinRule } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/histogram'

export type { HistogramBin, HistogramBinRule, HistogramOptions } from '@umstack/core'

/** Frequency or density histogram of continuous numeric observations. */
@Component({
  selector: 'um-histogram',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmHistogram {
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
  readonly values = input.required<readonly ChartValue[]>()
  readonly bins = input<HistogramBinRule | undefined>(undefined)
  readonly binEdges = input<readonly number[] | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly density = input(false)
  readonly color = input<ChartColor | undefined>(undefined)
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    histogramView(readSignals({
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
      values: this.values,
      bins: this.bins,
      binEdges: this.binEdges,
      min: this.min,
      max: this.max,
      density: this.density,
      color: this.color,
      height: this.height,
    }), id, width, zoom)
}
