import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { liveChartView } from '@umstack/core'
import type { ChartExportFormat, ChartSeries, ChartShapeLabels, ChartZoomOptions, ChartZoomViewport, LiveChartMemory } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/live-chart'

export type { LiveChartOptions } from '@umstack/core'

/** Streaming line chart with stabilized Y domain, fixed gutter width, and pause/resume controls. */
@Component({
  selector: 'um-live-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (pausedChange)="pausedChange.emit($event)" (chartExport)="chartExport.emit($event)" />`,
})
export class UmLiveChart {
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
  readonly categories = input.required<readonly string[]>()
  readonly series = input.required<readonly ChartSeries[]>()
  readonly windowSize = input<number | undefined>(undefined)
  readonly yMin = input<number | undefined>(undefined)
  readonly yMax = input<number | undefined>(undefined)
  readonly domainPadding = input<number | undefined>(undefined)
  readonly shrinkRate = input<number | undefined>(undefined)
  readonly zeroBaseline = input(false)
  readonly paused = input<boolean | undefined>(undefined)
  readonly pendingCount = input<number | undefined>(undefined)
  readonly gutterWidth = input<number | undefined>(undefined)
  readonly height = input<number | undefined>(undefined)
  readonly pausedChange = output<boolean>()
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport, memory?: LiveChartMemory, pausedHere?: boolean) =>
    liveChartView(readSignals({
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
      categories: this.categories,
      series: this.series,
      windowSize: this.windowSize,
      yMin: this.yMin,
      yMax: this.yMax,
      domainPadding: this.domainPadding,
      shrinkRate: this.shrinkRate,
      zeroBaseline: this.zeroBaseline,
      paused: this.paused,
      pendingCount: this.pendingCount,
      gutterWidth: this.gutterWidth,
      height: this.height,
    }), id, width, zoom, memory, pausedHere)
}
