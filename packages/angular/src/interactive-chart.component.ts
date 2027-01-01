import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { interactiveChartView } from '@umstack/core'
import type {
  BarChartLayout,
  ChartComparison,
  ChartExportFormat,
  ChartMarkedRange,
  ChartTargetLine,
  ChartZoomOptions,
  ChartZoomViewport,
  ComboChartSeries,
  DonutChartItem,
  InteractiveChartLabels,
  InteractiveChartType,
} from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/interactive-chart'

export type { InteractiveChartLabels, InteractiveChartOptions, InteractiveChartType } from '@umstack/core'

/** Line, bar, area, combo, or donut chart with zoom along the categories and export as a picture or CSV. */
@Component({
  selector: 'um-interactive-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmInteractiveChart {
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<InteractiveChartLabels> | undefined>(undefined)
  readonly zoomable = input(false)
  readonly zoomOptions = input<ChartZoomOptions | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly type = input<InteractiveChartType | undefined>(undefined)
  readonly categories = input<readonly string[] | undefined>(undefined)
  readonly series = input<readonly ComboChartSeries[] | undefined>(undefined)
  readonly items = input<readonly DonutChartItem[] | undefined>(undefined)
  readonly layout = input<BarChartLayout | undefined>(undefined)
  readonly stacked = input(false)
  readonly size = input<number | undefined>(undefined)
  readonly hideTotal = input(false)
  readonly height = input<number | undefined>(undefined)
  readonly barLayout = input<'grouped' | 'stacked' | undefined>(undefined)
  readonly zeroBaseline = input(true)
  readonly secondaryZeroBaseline = input(true)
  readonly primaryAxisLabel = input<string | undefined>(undefined)
  readonly secondaryAxisLabel = input<string | undefined>(undefined)
  readonly formatSecondaryValue = input<((value: number) => string) | undefined>(undefined)
  readonly min = input<number | undefined>(undefined)
  readonly max = input<number | undefined>(undefined)
  readonly secondaryMin = input<number | undefined>(undefined)
  readonly secondaryMax = input<number | undefined>(undefined)
  readonly targets = input<readonly ChartTargetLine[] | undefined>(undefined)
  readonly ranges = input<readonly ChartMarkedRange[] | undefined>(undefined)
  readonly comparison = input<ChartComparison | undefined>(undefined)
  readonly hideLegend = input(false)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    interactiveChartView(readSignals({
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
      type: this.type,
      categories: this.categories,
      series: this.series,
      items: this.items,
      layout: this.layout,
      stacked: this.stacked,
      size: this.size,
      hideTotal: this.hideTotal,
      height: this.height,
      barLayout: this.barLayout,
      zeroBaseline: this.zeroBaseline,
      secondaryZeroBaseline: this.secondaryZeroBaseline,
      primaryAxisLabel: this.primaryAxisLabel,
      secondaryAxisLabel: this.secondaryAxisLabel,
      formatSecondaryValue: this.formatSecondaryValue,
      min: this.min,
      max: this.max,
      secondaryMin: this.secondaryMin,
      secondaryMax: this.secondaryMax,
      targets: this.targets,
      ranges: this.ranges,
      comparison: this.comparison,
      hideLegend: this.hideLegend,
    }), id, width, zoom)
}
