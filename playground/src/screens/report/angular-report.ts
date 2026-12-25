import { Component, computed, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmBarChart } from '@umstack/angular/chart'
import { UmSelect } from '@umstack/angular/select'
import { UmStat } from '@umstack/angular/stat'
import { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow } from '@umstack/angular/table'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { describeReport, loadReport, noReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

@Component({
  selector: 'report-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmBarChart, UmButton, UmSelect, UmStat, UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="data.set($event)"
    >
      <ng-template>
        <div class="screen-row screen-row-end">
          <um-select [label]="texts().period" [options]="data().periods" [value]="period().value" (selectionChange)="selected.set($event.value)" />
          <um-btn color="primary" (click)="print()">{{ texts().print }}</um-btn>
        </div>
        <article class="screen-stack screen-print">
          <screen-heading [level]="subLevel()" [text]="texts().heading(period().label)" />
          <p class="screen-text">{{ created() }}</p>
          <div class="screen-grid">
            @for (card of view().cards; track card.label) { <um-stat [label]="card.label" [value]="card.value" /> }
          </div>
          <um-bar-chart [label]="texts().chart" [categories]="texts().faculties" [series]="view().series" [height]="240" [locale]="locale()" [labels]="labels()" />
          <um-table [aria-label]="texts().table">
            <um-table-header>
              <um-table-row>
                <um-table-column>{{ texts().course }}</um-table-column>
                <um-table-column>{{ texts().students }}</um-table-column>
                <um-table-column>{{ texts().finished }}</um-table-column>
                <um-table-column>{{ texts().grade }}</um-table-column>
              </um-table-row>
            </um-table-header>
            <um-table-body>
              @for (row of view().rows; track row.id) {
                <um-table-row>
                  <um-table-cell>{{ row.course }}</um-table-cell>
                  <um-table-cell>{{ row.students }}</um-table-cell>
                  <um-table-cell>{{ row.finished }}</um-table-cell>
                  <um-table-cell>{{ row.grade }}</um-table-cell>
                </um-table-row>
              }
              <um-table-row>
                <um-table-cell><strong>{{ texts().total }}</strong></um-table-cell>
                <um-table-cell><strong>{{ view().totals.students }}</strong></um-table-cell>
                <um-table-cell><strong>{{ view().totals.finished }}</strong></um-table-cell>
                <um-table-cell><strong>{{ view().totals.grade }}</strong></um-table-cell>
              </um-table-row>
            </um-table-body>
          </um-table>
        </article>
      </ng-template>
    </screen-frame>
  `,
})
export class ReportScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<ReportData>>(loadReport)

  readonly data = signal(noReport)
  readonly selected = signal('')
  readonly texts = computed(() => reportTexts[this.locale()])
  readonly labels = computed(() => reportChartLabels[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  readonly period = computed(() => selectPeriod(this.data(), this.selected()))
  readonly view = computed(() => describeReport(this.period(), this.locale()))
  readonly created = computed(() => this.texts().created(formatDate(this.locale(), this.data().created)))

  print() {
    window.print()
  }
}
