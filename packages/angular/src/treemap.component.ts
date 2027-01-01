import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { treemapView } from '@umstack/core'
import type { ChartExportFormat, ChartShapeLabels, ChartZoomOptions, ChartZoomViewport, TreemapItem } from '@umstack/core'
import { UmChartShapeFrame, readSignals } from './chart-shape-frame.js'
import { injectI18n } from './i18n.js'
import '@umstack/core/css/treemap'

export type { TreemapItem, TreemapOptions } from '@umstack/core'

/** Proportional squarified treemap with group textures, 2D keyboard navigation, and zoom/export. */
@Component({
  selector: 'um-treemap',
  standalone: true,
  imports: [UmChartShapeFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<um-chart-shape-frame [create]="create" (chartExport)="chartExport.emit($event)" />`,
})
export class UmTreemap {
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
  readonly items = input.required<readonly TreemapItem[]>()
  readonly height = input<number | undefined>(undefined)
  readonly chartExport = output<{ format: ChartExportFormat; filename: string }>()

  private readonly i18n = injectI18n()
  protected readonly create = (id: string, width?: number, zoom?: ChartZoomViewport) =>
    treemapView(readSignals({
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
      items: this.items,
      height: this.height,
    }), id, width, zoom)
}
