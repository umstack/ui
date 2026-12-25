<script lang="ts">
  import { BarChart, DonutChart, LineChart } from '@umstack/svelte/chart'
  import { Select } from '@umstack/svelte/select'
  import { Stat } from '@umstack/svelte/stat'
  import ScreenFrame from '../ScreenFrame.svelte'
  import type { ScreenProps } from '../screen'
  import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

  let { locale = 'en', headingLevel = 1, load = loadDashboard }: ScreenProps<DashboardData> = $props()

  let data = $state.raw(noDashboard)
  let period = $state<DashboardPeriod>('week')
  const texts = $derived(dashboardTexts[locale])
  const categories = $derived(data[period].categories)
  const view = $derived(describeDashboard(data[period], locale))
</script>

<ScreenFrame {...texts} {locale} {headingLevel} {load} onData={loaded => { data = loaded }}>
  <div class="screen-row">
    <Select label={texts.period} options={texts.periods} value={period} onSelectionChange={value => { period = value as DashboardPeriod }} />
  </div>
  <div class="screen-grid">
    {#each view.cards as card (card.label)}<Stat {...card} />{/each}
  </div>
  <div class="screen-grid screen-grid-wide">
    <LineChart label={texts.visitsTitle} {categories} series={view.visits} height={240} {locale} labels={chartLabels[locale]} />
    <BarChart label={texts.finishedTitle} {categories} series={view.finished} height={240} {locale} labels={chartLabels[locale]} />
    <DonutChart label={texts.formatsTitle} items={view.formats} {locale} labels={chartLabels[locale]} />
  </div>
</ScreenFrame>
