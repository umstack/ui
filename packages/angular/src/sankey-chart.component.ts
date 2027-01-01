import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { sankeyChartView } from '@umstack/core'
import type { ChartExportFormat, ChartZoomOptions, ChartZoomViewport, SankeyChartLabels, SankeyLink, SankeyNode } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/sankey-chart'

export type { SankeyChartLabels, SankeyChartOptions, SankeyChartSummary, SankeyLink, SankeyNode } from '@umstack/core'

/** Sankey chart: how much flows from one node to the next. Flows that lead back are listed in the table and not drawn. */
@Component({
  selector: 'um-sankey-chart',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmSankeyChart {
  private readonly i18n = injectI18n()
  readonly label = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly hideLabel = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly formatValue = input<((value: number) => string) | undefined>(undefined)
  readonly labels = input<Partial<SankeyChartLabels> | undefined>(undefined)
  readonly zoomable = input(false)
  readonly zoomOptions = input<ChartZoomOptions | undefined>(undefined)
  readonly exportable = input(false)
  readonly exportFilename = input<string | undefined>(undefined)
  readonly links = input.required<readonly SankeyLink[]>()
  readonly nodes = input<readonly SankeyNode[] | undefined>(undefined)
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    sankeyChartView(readSignals({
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
      links: this.links,
      nodes: this.nodes,
      height: this.height,
    }), id, width, zoom)
}
