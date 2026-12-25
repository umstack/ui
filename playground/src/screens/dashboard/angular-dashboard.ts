import { Component, computed, input, signal } from '@angular/core'
import { UmBarChart, UmDonutChart, UmLineChart } from '@umstack/angular/chart'
import { UmSelect } from '@umstack/angular/select'
import { UmStat } from '@umstack/angular/stat'
import { ScreenFrame } from '../angular-screen'
import type { HeadingLevel, LoadScreen, ScreenLocale } from '../screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

@Component({
  selector: 'dashboard-screen',
  standalone: true,
  imports: [ScreenFrame, UmBarChart, UmDonutChart, UmLineChart, UmSelect, UmStat],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="data.set($event)"
    >
      <ng-template>
        <div class="screen-row">
          <um-select [label]="texts().period" [options]="texts().periods" [value]="period()" (selectionChange)="choose($event.value)" />
        </div>
        <div class="screen-grid">
          @for (card of view().cards; track card.label) {
            <um-stat [label]="card.label" [value]="card.value" [trend]="card.trend" [tone]="card.tone" />
          }
        </div>
        <div class="screen-grid screen-grid-wide">
          <um-line-chart [label]="texts().visitsTitle" [categories]="numbers().categories" [series]="view().visits" [height]="240" [locale]="locale()" [labels]="labels()" />
          <um-bar-chart [label]="texts().finishedTitle" [categories]="numbers().categories" [series]="view().finished" [height]="240" [locale]="locale()" [labels]="labels()" />
          <um-donut-chart [label]="texts().formatsTitle" [items]="view().formats" [locale]="locale()" [labels]="labels()" />
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class DashboardScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<DashboardData>>(loadDashboard)

  readonly data = signal(noDashboard)
  readonly period = signal<DashboardPeriod>('week')
  readonly texts = computed(() => dashboardTexts[this.locale()])
  readonly labels = computed(() => chartLabels[this.locale()])
  readonly numbers = computed(() => this.data()[this.period()])
  readonly view = computed(() => describeDashboard(this.numbers(), this.locale()))

  choose(period: string) {
    this.period.set(period as DashboardPeriod)
  }
}
