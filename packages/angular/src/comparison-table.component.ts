import '@umstack/core/css/comparison-table'
import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef,
  inject, input, output, untracked, viewChild,
} from '@angular/core'
import type { AfterViewInit } from '@angular/core'
import { cls, ComparisonTableController } from '@umstack/core'
import type { ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'
import { injectServerView } from './server-view.js'
import { injectI18n } from './i18n.js'

export type { ComparisonCellObject, ComparisonCellStatus, ComparisonCellValue, ComparisonColumn, ComparisonRow, ComparisonTableLabels, ComparisonTableOptions } from '@umstack/core'

@Component({
  selector: 'um-comparison-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('comparison-table', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmComparisonTable implements AfterViewInit {
  readonly columns = input<readonly ComparisonColumn[]>([])
  readonly rows = input<readonly ComparisonRow[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly differencesOnly = input<boolean | undefined>(undefined)
  readonly defaultDifferencesOnly = input<boolean | undefined>(undefined)
  readonly highlightedColumn = input<string | undefined>(undefined)
  readonly stickyHeader = input<boolean | undefined>(undefined)
  readonly hideToolbar = input<boolean | undefined>(undefined)
  readonly collapsibleGroups = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<ComparisonTableLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly differencesOnlyChange = output<boolean>()
  readonly columnAction = output<{ columnKey: string; column: ComparisonColumn }>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<ComparisonTableOptions>(() => ({
    columns: this.columns(),
    rows: this.rows(),
    label: this.label(),
    differencesOnly: this.differencesOnly(),
    defaultDifferencesOnly: this.defaultDifferencesOnly(),
    highlightedColumn: this.highlightedColumn(),
    stickyHeader: this.stickyHeader(),
    hideToolbar: this.hideToolbar(),
    collapsibleGroups: this.collapsibleGroups(),
    labels: this.labels(),
    i18n: this.i18n(),
    onDifferencesOnlyChange: value => this.differencesOnlyChange.emit(value),
    onColumnAction: (columnKey, column) => this.columnAction.emit({ columnKey, column }),
  }))
  private controller: ComparisonTableController | undefined
  private readonly renderOnServer = injectServerView()

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) { this.controller.sync(); return }
        this.controller = new ComparisonTableController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }

  ngAfterViewInit() { this.renderOnServer(this.rootEl().nativeElement, () => new ComparisonTableController(null, this.options)) }
}
