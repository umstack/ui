import '@umstack/core/css/seat-map'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import type { AfterViewInit } from '@angular/core'
import { cls, SeatMapController } from '@umstack/core'
import type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone } from '@umstack/core'
import { injectServerView } from './server-view.js'
import { injectI18n } from './i18n.js'

export type { SeatMapItem, SeatMapLabels, SeatMapMode, SeatMapOptions, SeatMapSelectionMode, SeatMapZone, SeatStatus } from '@umstack/core'

@Component({
  selector: 'um-seat-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('seat-map', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmSeatMap implements AfterViewInit {
  readonly items = input<readonly SeatMapItem[]>([])
  readonly zones = input<readonly SeatMapZone[] | undefined>(undefined)
  readonly mode = input<SeatMapMode | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly stageLabel = input<string | undefined>(undefined)
  readonly selectionMode = input<SeatMapSelectionMode | undefined>(undefined)
  readonly selectedIds = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedIds = input<Iterable<string> | undefined>(undefined)
  readonly maxSelected = input<number | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly showLegend = input<boolean | undefined>(undefined)
  readonly showZoom = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<SeatMapLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly selectionChange = output<{ ids: string[]; items: SeatMapItem[] }>()
  readonly itemAction = output<SeatMapItem>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<SeatMapOptions>(() => ({
    items: this.items(),
    zones: this.zones(),
    mode: this.mode(),
    label: this.label(),
    stageLabel: this.stageLabel(),
    selectionMode: this.selectionMode(),
    selectedIds: this.selectedIds(),
    defaultSelectedIds: this.defaultSelectedIds(),
    maxSelected: this.maxSelected(),
    name: this.name(),
    required: this.required(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    errorMessage: this.errorMessage(),
    showLegend: this.showLegend(),
    showZoom: this.showZoom(),
    labels: this.labels(),
    i18n: this.i18n(),
    onSelectionChange: (ids, items) => this.selectionChange.emit({ ids, items }),
    onItemAction: item => this.itemAction.emit(item),
  }))
  private controller: SeatMapController | undefined
  private readonly renderOnServer = injectServerView()

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new SeatMapController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  ngAfterViewInit() { this.renderOnServer(this.rootEl().nativeElement, () => new SeatMapController(null, this.options)) }
}
