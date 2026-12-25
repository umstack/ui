/** @jsxImportSource @remix-run/component */
import type { Handle } from '@remix-run/component'
import { BarChart, DonutChart, LineChart } from '@umstack/remix/chart'
import { Select } from '@umstack/remix/select'
import { Stat } from '@umstack/remix/stat'
import { ScreenFrame } from '../remix-screen'
import type { ScreenProps } from '../screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

export function DashboardScreen(handle: Handle<ScreenProps<DashboardData>>) {
  let data = noDashboard
  let period: DashboardPeriod = 'week'

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadDashboard } = handle.props
    const texts = dashboardTexts[locale]
    const { categories } = data[period]
    const { cards, visits, finished, formats } = describeDashboard(data[period], locale)
    return (
      <ScreenFrame
        {...texts}
        locale={locale}
        headingLevel={headingLevel}
        load={load}
        onData={(loaded: DashboardData) => {
          data = loaded
          void handle.update()
        }}
      >
        <div class="screen-stack">
          <div class="screen-row">
            <Select
              setup={{ labelPlacement: 'outside' }}
              label={texts.period}
              options={texts.periods}
              value={period}
              onSelectionChange={(value: string) => {
                period = value as DashboardPeriod
                void handle.update()
              }}
            />
          </div>
          <div class="screen-grid">
            {/* The tone is read once, so another period needs new cards. */}
            {cards.map(card => <Stat key={`${period} ${card.label}`} setup={{ tone: card.tone }} label={card.label} value={card.value} trend={card.trend} />)}
          </div>
          <div class="screen-grid screen-grid-wide">
            <LineChart label={texts.visitsTitle} categories={categories} series={visits} height={240} locale={locale} labels={chartLabels[locale]} />
            <BarChart label={texts.finishedTitle} categories={categories} series={finished} height={240} locale={locale} labels={chartLabels[locale]} />
            <DonutChart label={texts.formatsTitle} items={formats} locale={locale} labels={chartLabels[locale]} />
          </div>
        </div>
      </ScreenFrame>
    )
  }
}
