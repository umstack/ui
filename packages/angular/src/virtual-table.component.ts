import '@umstack/core/css/virtual-table'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, VirtualTableController } from '@umstack/core'
import type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { VirtualTableColumn, VirtualTableLabels, VirtualTableOptions, VirtualTableRange, VirtualTableRow, VirtualTableSelectionMode, VirtualTableSort } from '@umstack/core'

@Component({
  selector: 'um-virtual-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('table-root virtual-table', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmVirtualTable implements AfterViewChecked {
  readonly columns = input<readonly VirtualTableColumn[]>([])
  readonly rows = input<readonly (VirtualTableRow | undefined)[]>([])
  readonly rowCount = input<number | undefined>(undefined)
  readonly rowKey = input<string | ((row: VirtualTableRow) => string) | undefined>(undefined)
  readonly rowHeight = input<number | undefined>(undefined)
  readonly maxHeight = input<number | undefined>(undefined)
  readonly sort = input<VirtualTableSort | null | undefined>(undefined)
  readonly defaultSort = input<VirtualTableSort | null | undefined>(undefined)
  readonly manualSort = input<boolean | undefined>(undefined)
  readonly selectionMode = input<VirtualTableSelectionMode | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabledKeys = input<Iterable<string> | undefined>(undefined)
  readonly stickyFirstColumn = input<boolean | undefined>(undefined)
  readonly striped = input<boolean | undefined>(undefined)
  readonly compact = input<boolean | undefined>(undefined)
  readonly loading = input<boolean | undefined>(undefined)
  /** Makes the name of each row a button for `(rowAction)`. */
  readonly rowActions = input(false)
  readonly locale = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<VirtualTableLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly sortChange = output<VirtualTableSort>()
  readonly selectionChange = output<string[]>()
  readonly rowAction = output<{ key: string; row: VirtualTableRow }>()
  readonly rangeChange = output<VirtualTableRange>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<VirtualTableOptions>(() => ({
    columns: this.columns(),
    rows: this.rows(),
    rowCount: this.rowCount(),
    rowKey: this.rowKey(),
    rowHeight: this.rowHeight(),
    maxHeight: this.maxHeight(),
    sort: this.sort(),
    defaultSort: this.defaultSort(),
    manualSort: this.manualSort(),
    selectionMode: this.selectionMode(),
    selectedKeys: this.selectedKeys(),
    defaultSelectedKeys: this.defaultSelectedKeys(),
    disabledKeys: this.disabledKeys(),
    stickyFirstColumn: this.stickyFirstColumn(),
    striped: this.striped(),
    compact: this.compact(),
    loading: this.loading(),
    rowActions: this.rowActions(),
    locale: this.locale(),
    label: this.label(),
    labels: this.labels(),
    i18n: this.i18n(),
    onSortChange: sort => this.sortChange.emit(sort),
    onSelectionChange: keys => this.selectionChange.emit(keys),
    onRowAction: (key, row) => this.rowAction.emit({ key, row }),
    onRangeChange: range => this.rangeChange.emit(range),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.options, VirtualTableController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
