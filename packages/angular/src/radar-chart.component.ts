import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { radarChartView } from '@umstack/core'
import type { ChartExportFormat, ChartSeries, RadarChartLabels } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/radar-chart'

export type { RadarChartLabels, RadarChartOptions, RadarChartSummary } from '@umstack/core'

/** Radar chart that compares a few series over the same categories, one spoke for each category. */
@Component({
  selector: 'um-radar-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmRadarChart {
  private readonly i18n = injectI18n()
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<RadarChartLabels> | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ChartSeries[]>()
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly hideArea = input(false)
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  protected readonly create = (id: string, width?: number) =>
    radarChartView(readSignals({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      exportable: this.exportable,
      exportFilename: this.exportFilename,
      categories: this.categories,
      series: this.series,
      min: this.min,
      max: this.max,
      hideArea: this.hideArea,
      height: this.height,
    }), id, width)
}
