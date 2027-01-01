import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { sunburstChartView } from '@umstack/core'
import type { ChartExportFormat, SunburstChartLabels, SunburstItem } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/sunburst-chart'

export type { SunburstChartLabels, SunburstChartOptions, SunburstChartSummary, SunburstItem } from '@umstack/core'

/** Sunburst chart: parts of a whole in rings, where each ring splits the one inside it. */
@Component({
  selector: 'um-sunburst-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmSunburstChart {
  private readonly i18n = injectI18n()
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<SunburstChartLabels> | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly items = input.required<readonly SunburstItem[]>()
  readonly maxDepth = input<number | undefined>(undefined)
  readonly size = input<number | undefined>(undefined)
  readonly hideTotal = input(false)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  protected readonly create = (id: string) =>
    sunburstChartView(readSignals({
      label: this.label,
      description: this.description,
      hideLabel: this.hideLabel,
      locale: () => this.locale() ?? this.i18n().locale,
      i18n: this.i18n,
      formatValue: this.formatValue,
      labels: this.labels,
      exportable: this.exportable,
      exportFilename: this.exportFilename,
      items: this.items,
      maxDepth: this.maxDepth,
      size: this.size,
      hideTotal: this.hideTotal,
    }), id)
}
