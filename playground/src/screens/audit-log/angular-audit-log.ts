import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmChip } from '@umstack/angular/chip'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmSearchInput } from '@umstack/angular/search-input'
import { UmSelect } from '@umstack/angular/select'
import { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow } from '@umstack/angular/table'
import { ScreenFrame } from '../angular-screen'
import { downloadFile, focusAfterUpdate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { auditCells, auditColumns, auditLogTexts, auditStatus, exportAuditLog, filterAuditLog, loadAuditLog, noteExport, severityColors, startAuditLog, visibleEvents, type AuditEvent } from './audit-log'

@Component({
  selector: 'audit-log-screen',
  standalone: true,
  imports: [ScreenFrame, UmButton, UmChip, UmEmptyState, UmSearchInput, UmSelect, UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="status()" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <div class="screen-row screen-row-end">
            <div class="screen-grow">
              <um-search-input [label]="texts().search" [clearLabel]="texts().clearSearch" [value]="log().query" (valueChange)="filter({ query: $event })" />
            </div>
            <um-select [label]="texts().severity" [options]="severities()" [value]="log().severity" (selectionChange)="filter({ severity: $event.value })" />
          </div>
          @if (events().length > 0) {
            <um-table [aria-label]="texts().title">
              <um-table-header>
                <um-table-row>
                  @for (column of columns; track column) { <um-table-column>{{ texts().columns[column] }}</um-table-column> }
                </um-table-row>
              </um-table-header>
              <um-table-body>
                @for (event of events(); track event.id) {
                  <um-table-row>
                    @for (column of columns; track column) {
                      <um-table-cell>
                        @if (column === 'severity') {
                          <um-chip size="sm" variant="flat" [color]="colors[event.severity]">{{ texts().severities[event.severity] }}</um-chip>
                        } @else { {{ cells(event, locale())[column] }} }
                      </um-table-cell>
                    }
                  </um-table-row>
                }
              </um-table-body>
            </um-table>
            <div class="screen-row">
              <um-btn (click)="save('csv')">{{ texts().csv }}</um-btn>
              <um-btn variant="light" (click)="save('json')">{{ texts().json }}</um-btn>
            </div>
          } @else {
            <um-empty-state [title]="texts().noMatchTitle" [description]="texts().noMatchText" [headingLevel]="subLevel()">
              <um-btn (click)="clear()">{{ texts().clear }}</um-btn>
            </um-empty-state>
          }
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class AuditLogScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<AuditEvent[]>>(loadAuditLog)

  readonly cells = auditCells
  readonly colors = severityColors
  readonly columns = auditColumns
  readonly log = signal(startAuditLog())
  readonly texts = computed(() => auditLogTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly events = computed(() => visibleEvents(this.log()))
  readonly status = computed(() => auditStatus(this.log(), this.locale()))
  readonly severities = computed(() => Object.entries(this.texts().severities).map(([value, label]) => ({ value, label })))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(events: AuditEvent[]) {
    this.log.set(startAuditLog(events))
  }

  filter(change: Parameters<typeof filterAuditLog>[1]) {
    this.log.update(log => filterAuditLog(log, change))
  }

  save(format: 'csv' | 'json') {
    downloadFile(exportAuditLog(this.log(), format, this.locale()))
    this.log.update(log => noteExport(log, this.locale()))
  }

  clear() {
    this.open(this.log().events)
    focusAfterUpdate(() => this.host.nativeElement, 'input')
  }
}
