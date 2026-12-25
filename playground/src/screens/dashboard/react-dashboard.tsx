/** @jsxImportSource react */
import { useState } from 'react'
import { BarChart, DonutChart, LineChart } from '@umstack/react/chart'
import { Select } from '@umstack/react/select'
import { Stat } from '@umstack/react/stat'
import { ScreenFrame } from '../react-screen'
import type { ScreenProps } from '../screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, noDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

export function DashboardScreen({ locale = 'en', headingLevel = 1, load = loadDashboard }: ScreenProps<DashboardData>) {
  const texts = dashboardTexts[locale]
  const [data, setData] = useState(noDashboard)
  const [period, setPeriod] = useState<DashboardPeriod>('week')
  const { categories } = data[period]
  const { cards, visits, finished, formats } = describeDashboard(data[period], locale)

  return (
    <ScreenFrame {...texts} locale={locale} headingLevel={headingLevel} load={load} onData={setData}>
      <div className="screen-row">
        <Select label={texts.period} options={texts.periods} value={period} onSelectionChange={value => setPeriod(value as DashboardPeriod)} />
      </div>
      <div className="screen-grid">
        {cards.map(card => <Stat key={card.label} {...card} />)}
      </div>
      <div className="screen-grid screen-grid-wide">
        <LineChart label={texts.visitsTitle} categories={categories} series={visits} height={240} locale={locale} labels={chartLabels[locale]} />
        <BarChart label={texts.finishedTitle} categories={categories} series={finished} height={240} locale={locale} labels={chartLabels[locale]} />
        <DonutChart label={texts.formatsTitle} items={formats} locale={locale} labels={chartLabels[locale]} />
      </div>
    </ScreenFrame>
  )
}
