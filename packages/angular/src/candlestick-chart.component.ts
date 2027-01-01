import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { candlestickChartView } from '@umstack/core'
import type { CandlestickChartLabels, CandlestickItem, ChartColor, ChartExportFormat, ChartZoomOptions, ChartZoomViewport } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/candlestick-chart'

export type { CandlestickChartLabels, CandlestickChartOptions, CandlestickChartSummary, CandlestickItem } from '@umstack/core'

/** Candlestick chart: the opening, highest, lowest, and closing value of each period. */
@Component({
  selector: 'um-candlestick-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmCandlestickChart {
  private readonly i18n = injectI18n()
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<CandlestickChartLabels> | undefined>(undefined)
  readonly zoomable = input(false)
  readonly zoomOptions = input<ChartZoomOptions | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly items = input.required<readonly CandlestickItem[]>()
  readonly risingColor = input<ChartColor | undefined>(undefined)
  readonly fallingColor = input<ChartColor | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    candlestickChartView(readSignals({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      zoomable: this.zoomable,
      zoomOptions: this.zoomOptions,
      exportable: this.exportable,
      exportFilename: this.exportFilename,
      items: this.items,
      risingColor: this.risingColor,
      fallingColor: this.fallingColor,
      min: this.min,
      max: this.max,
      height: this.height,
    }), id, width, zoom)
}
