import '@umstack/core/css/pivot-table'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, PivotTableController } from '@umstack/core'
import type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotTableLabels, PivotTableOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { PivotAggregatorFn, PivotAggregatorName, PivotCellSelection, PivotSort, PivotSortDirection, PivotTableLabels, PivotTableOptions } from '@umstack/core'

@Component({
  selector: 'um-pivot-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('pivot-table', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmPivotTable implements AfterViewChecked {
  readonly data = input<readonly Record<string, unknown>[]>([])
  readonly rows = input<readonly string[]>([])
  readonly columns = input<readonly string[] | undefined>(undefined)
  readonly valueField = input<string | undefined>(undefined)
  readonly aggregator = input<PivotAggregatorName | undefined>(undefined)
  readonly defaultAggregator = input<PivotAggregatorName | undefined>(undefined)
  readonly customAggregator = input<PivotAggregatorFn | undefined>(undefined)
  readonly sort = input<PivotSort | null | undefined>(undefined)
  readonly defaultSort = input<PivotSort | null | undefined>(undefined)
  readonly expandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultExpandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly showRowTotals = input<boolean | undefined>(undefined)
  readonly showColumnTotals = input<boolean | undefined>(undefined)
  readonly showAggregatorControl = input<boolean | undefined>(undefined)
  readonly virtualized = input<boolean | undefined>(undefined)
  readonly rowHeight = input<number | undefined>(undefined)
  readonly maxHeight = input<number | undefined>(undefined)
  readonly formatValue = input<((value: number, aggregator: PivotAggregatorName) => string) | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  /** Makes the cells buttons for `(cellSelect)`. */
  readonly selectableCells = input(false)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<PivotTableLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly aggregatorChange = output<PivotAggregatorName>()
  readonly sortChange = output<PivotSort | null>()
  readonly expandedChange = output<string[]>()
  readonly cellSelect = output<PivotCellSelection>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<PivotTableOptions>(() => ({
    data: this.data(),
    rows: this.rows(),
    columns: this.columns(),
    valueField: this.valueField(),
    aggregator: this.aggregator(),
    defaultAggregator: this.defaultAggregator(),
    customAggregator: this.customAggregator(),
    sort: this.sort(),
    defaultSort: this.defaultSort(),
    expandedKeys: this.expandedKeys(),
    defaultExpandedKeys: this.defaultExpandedKeys(),
    showRowTotals: this.showRowTotals(),
    showColumnTotals: this.showColumnTotals(),
    showAggregatorControl: this.showAggregatorControl(),
    virtualized: this.virtualized(),
    rowHeight: this.rowHeight(),
    maxHeight: this.maxHeight(),
    formatValue: this.formatValue(),
    locale: this.locale(),
    selectableCells: this.selectableCells(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onAggregatorChange: aggregator => this.aggregatorChange.emit(aggregator),
    onSortChange: sort => this.sortChange.emit(sort),
    onExpandedChange: keys => this.expandedChange.emit(keys),
    onCellSelect: cell => this.cellSelect.emit(cell),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.options, PivotTableController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
