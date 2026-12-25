/** @jsxImportSource @solidjs/web */
import { createMemo, createSignal, For } from 'solid-js'
import { BarChart, DonutChart, LineChart } from '@umstack/solid/chart'
import { Select } from '@umstack/solid/select'
import { Stat } from '@umstack/solid/stat'
import { ScreenFrame } from '../solid-screen'
import type { ScreenProps } from '../screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

export function DashboardScreen(props: ScreenProps<DashboardData>) {
  const locale = () => props.locale ?? 'en'
  const texts = () => dashboardTexts[locale()]
  const [data, setData] = createSignal(noDashboard)
  const [period, setPeriod] = createSignal<DashboardPeriod>('week')
  const categories = () => data()[period()].categories
  const view = createMemo(() => describeDashboard(data()[period()], locale()))

  return (
    <ScreenFrame {...texts()} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadDashboard} onData={setData}>
      <div class="screen-row">
        <Select label={texts().period} options={texts().periods} value={period()} onSelectionChange={value => setPeriod(value as DashboardPeriod)} />
      </div>
      <div class="screen-grid">
        <For each={view().cards}>{card => <Stat {...card} />}</For>
      </div>
      <div class="screen-grid screen-grid-wide">
        <LineChart label={texts().visitsTitle} categories={categories()} series={view().visits} height={240} locale={locale()} labels={chartLabels[locale()]} />
        <BarChart label={texts().finishedTitle} categories={categories()} series={view().finished} height={240} locale={locale()} labels={chartLabels[locale()]} />
        <DonutChart label={texts().formatsTitle} items={view().formats} locale={locale()} labels={chartLabels[locale()]} />
      </div>
    </ScreenFrame>
  )
}
