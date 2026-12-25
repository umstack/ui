import '@umstack/core/css/org-chart'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import type { AfterViewInit } from '@angular/core'
import { cls, OrgChartController } from '@umstack/core'
import type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode } from '@umstack/core'
import { injectServerView } from './server-view.js'
import { injectI18n } from './i18n.js'

export type { OrgChartLabels, OrgChartNode, OrgChartOptions, OrgChartOrientation, OrgChartSelectionMode }

@Component({
  selector: 'um-org-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('org-chart', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmOrgChart implements AfterViewInit {
  readonly items = input<readonly OrgChartNode[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly orientation = input<OrgChartOrientation | undefined>(undefined)
  readonly selectionMode = input<OrgChartSelectionMode | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly expandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultExpandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly hideToolbar = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<OrgChartLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly selectionChange = output<string[]>()
  readonly expandedChange = output<string[]>()
  readonly action = output<OrgChartNode>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<OrgChartOptions>(() => ({
    items: this.items(),
    label: this.label(),
    orientation: this.orientation(),
    selectionMode: this.selectionMode(),
    selectedKeys: this.selectedKeys(),
    defaultSelectedKeys: this.defaultSelectedKeys(),
    expandedKeys: this.expandedKeys(),
    defaultExpandedKeys: this.defaultExpandedKeys(),
    searchable: this.searchable(),
    hideToolbar: this.hideToolbar(),
    disabled: this.disabled(),
    labels: this.labels(),
    i18n: this.i18n(),
    onSelectionChange: keys => this.selectionChange.emit(keys),
    onExpandedChange: keys => this.expandedChange.emit(keys),
    onAction: node => this.action.emit(node),
  }))
  private controller: OrgChartController | undefined
  private readonly renderOnServer = injectServerView()

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new OrgChartController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  ngAfterViewInit() { this.renderOnServer(this.rootEl().nativeElement, () => new OrgChartController(null, this.options)) }
}
