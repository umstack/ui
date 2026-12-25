import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmChip } from '@umstack/angular/chip'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmPagination } from '@umstack/angular/pagination'
import { UmSearchInput } from '@umstack/angular/search-input'
import { UmSelect } from '@umstack/angular/select'
import { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow } from '@umstack/angular/table'
import { ScreenFrame } from '../angular-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { courseColors, filterList, listCount, listPageLabel, listTexts, loadList, startList, visibleList, type CourseRow, type ListState } from './list'

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

@Component({
  selector: 'list-screen',
  standalone: true,
  imports: [ScreenFrame, UmButton, UmChip, UmEmptyState, UmPagination, UmSearchInput, UmSelect, UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="count()" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <div class="screen-row screen-row-end">
            <div class="screen-grow">
              <um-search-input [label]="texts().search" [clearLabel]="texts().clearSearch" [value]="list().query" (valueChange)="filter({ query: $event })" />
            </div>
            <um-select [label]="texts().status" [options]="statuses()" [value]="list().status" (selectionChange)="filterStatus($event.value)" />
            <um-select [label]="texts().format" [options]="formats()" [value]="list().format" (selectionChange)="filterFormat($event.value)" />
          </div>
          @if (visible().rows.length > 0) {
            <um-table [aria-label]="texts().title">
              <um-table-header>
                <um-table-row>
                  @for (column of columns(); track column.value) { <um-table-column>{{ column.label }}</um-table-column> }
                </um-table-row>
              </um-table-header>
              <um-table-body>
                @for (row of visible().rows; track row.id) {
                  <um-table-row>
                    <um-table-cell>{{ row.name }}</um-table-cell>
                    <um-table-cell>{{ row.teacher }}</um-table-cell>
                    <um-table-cell><um-chip size="sm" variant="flat" [color]="colors[row.status]">{{ texts().statuses[row.status] }}</um-chip></um-table-cell>
                    <um-table-cell>{{ texts().formats[row.format] }}</um-table-cell>
                    <um-table-cell>{{ formatDate(locale(), row.starts) }}</um-table-cell>
                    <um-table-cell>{{ formatNumber(locale(), row.students) }}</um-table-cell>
                  </um-table-row>
                }
              </um-table-body>
            </um-table>
          } @else {
            <um-empty-state [title]="texts().noMatchTitle" [description]="texts().noMatchText" [headingLevel]="subLevel()">
              <um-btn (click)="clear()">{{ texts().clear }}</um-btn>
            </um-empty-state>
          }
          @if (visible().pages > 1) {
            <um-pagination
              [total]="visible().pages" [page]="list().page" [showControls]="true" [label]="texts().pages"
              [getItemAriaLabel]="pageLabel()" (pageChange)="openPage($event)"
            />
          }
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class ListScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<CourseRow[]>>(loadList)

  readonly colors = courseColors
  readonly formatDate = formatDate
  readonly formatNumber = formatNumber
  readonly list = signal(startList())
  readonly texts = computed(() => listTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly visible = computed(() => visibleList(this.list()))
  readonly count = computed(() => listCount(this.list(), this.locale()))
  readonly statuses = computed(() => toOptions(this.texts().statuses))
  readonly formats = computed(() => toOptions(this.texts().formats))
  readonly columns = computed(() => toOptions(this.texts().columns))
  readonly pageLabel = computed(() => listPageLabel(this.locale()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(rows: CourseRow[]) {
    this.list.set(startList(rows))
  }

  filter(change: Parameters<typeof filterList>[1]) {
    this.list.update(list => filterList(list, change))
  }

  filterStatus(status: string) {
    this.filter({ status: status as ListState['status'] })
  }

  filterFormat(format: string) {
    this.filter({ format: format as ListState['format'] })
  }

  openPage(page: number) {
    this.list.update(list => ({ ...list, page }))
  }

  clear() {
    this.open(this.list().rows)
    focusAfterUpdate(() => this.host.nativeElement, 'input')
  }
}
