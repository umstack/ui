import { createRoot } from '@remix-run/component'
import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '@umstack/remix/chart'
import { enrollmentChange, ordersCombo, regionalMultiples, revenueShare, revenueStacked, trafficArea } from './catalog-example-data'

const demos = {
  'line-chart': () => <LineChart {...enrollmentChange} />,
  'bar-chart': () => (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <BarChart {...revenueStacked} />
      <BarChart {...revenueShare} />
    </div>
  ),
  'area-chart': () => <AreaChart {...trafficArea} />,
  'combo-chart': () => <ComboChart {...ordersCombo} />,
  'small-multiples': () => <SmallMultiples {...regionalMultiples} />,
}
export type ChartsBarsKind = keyof typeof demos

export function mountRemixChartsBars(container: HTMLElement, kind: ChartsBarsKind) {
  const root = createRoot(container)
  root.render(demos[kind]())
  return () => root.dispose()
}
