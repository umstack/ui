import '@umstack/core/css/table'
import { NgTemplateOutlet } from '@angular/common'
import {
  Component,
  ChangeDetectionStrategy,
  input,
  computed,
  output,
} from '@angular/core'
import type { TableLayout } from '@umstack/core'

@Component({
  selector: 'um-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div
      class="table-root"
      [attr.data-striped]="striped() ? 'true' : null"
      [attr.data-compact]="compact() ? 'true' : null"
      [attr.data-sticky-header]="stickyHeader() ? 'true' : null"
    >
      <div class="table-wrapper">
        <table
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()" class="table" [attr.data-layout]="layout() || null">
          <ng-content />
        </table>
      </div>
    </div>
  `,
})
export class UmTable {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly striped = input(false)
  readonly compact = input(false)
  readonly stickyHeader = input(false)
  readonly layout = input<TableLayout | undefined>(undefined)
}

@Component({
  selector: 'um-table-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <thead class="table-header">
      <ng-content />
    </thead>
  `,
})
export class UmTableHeader {}

@Component({
  selector: 'um-table-column',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <ng-template #headerContent><ng-content /></ng-template>
    <th
      class="table-column-header"
      scope="col"
      [attr.colspan]="colSpan() || null"
      [style.width]="resolvedWidth()"
      [attr.data-pinned]="pinned() || null"
      [attr.data-sortable]="sortable() ? '' : null"
      [attr.data-sort-direction]="sortDirection() || null"
      [attr.aria-sort]="ariaSort()"
    >
      @if (sortable() && sortButton()) {
        <button
          type="button"
          class="table-sort-button"
          (click)="onSortClick()"
        >
          <ng-container [ngTemplateOutlet]="headerContent" />
        </button>
      } @else {
        <ng-container [ngTemplateOutlet]="headerContent" />
      }
    </th>
  `,
})
export class UmTableColumn {
  readonly pinned = input<'left' | 'right' | undefined>(undefined)
  readonly sortable = input(false)
  readonly sortDirection = input<'asc' | 'desc' | undefined>(undefined)
  /**
   * When true alongside `[sortable]="true"`, renders `<button type="button" class="table-sort-button">`
   * and emits `(sort)` on click. Leave false when projecting your own header button.
   */
  readonly sortButton = input(false)
  readonly width = input<string | number | undefined>(undefined)
  readonly colSpan = input<number | undefined>(undefined)

  readonly sort = output<'asc' | 'desc'>()

  readonly resolvedWidth = computed(() => {
    const w = this.width()
    if (w === undefined) return null
    return typeof w === 'number' ? `${w}px` : w
  })

  protected readonly ariaSort = computed<'ascending' | 'descending' | 'none' | null>(() => {
    const dir = this.sortDirection()
    if (dir === 'asc') return 'ascending'
    if (dir === 'desc') return 'descending'
    return this.sortable() ? 'none' : null
  })

  protected onSortClick(): void {
    this.sort.emit(this.sortDirection() === 'asc' ? 'desc' : 'asc')
  }
}

@Component({
  selector: 'um-table-body',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <tbody class="table-body">
      <ng-content />
    </tbody>
  `,
})
export class UmTableBody {}

@Component({
  selector: 'um-table-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <tr
      class="table-row"
      [attr.data-selected]="selected() ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
    >
      <ng-content />
    </tr>
  `,
})
export class UmTableRow {
  readonly selected = input(false)
  readonly disabled = input(false)
}

@Component({
  selector: 'um-table-cell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <td
      class="table-cell"
      [attr.colspan]="colSpan() || null"
      [attr.data-pinned]="pinned() || null"
    >
      <ng-content />
    </td>
  `,
})
export class UmTableCell {
  readonly pinned = input<'left' | 'right' | undefined>(undefined)
  readonly colSpan = input<number | undefined>(undefined)
}

@Component({
  selector: 'um-table-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div class="table-footer">
      <ng-content />
    </div>
  `,
})
export class UmTableFooter {}
