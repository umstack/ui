import { createRoot } from '@remix-run/component'
import { AreaChart, ComboChart, SmallMultiples } from '@umstack/remix/chart'
import { ordersCombo, regionalMultiples, trafficArea } from './catalog-example-data'

export type ChartsBarsKind = 'area-chart' | 'combo-chart' | 'small-multiples'

export function mountRemixChartsBars(container: HTMLElement, kind: ChartsBarsKind) {
  const root = createRoot(container)
  root.render(
    kind === 'area-chart'
      ? <AreaChart {...trafficArea} />
      : kind === 'combo-chart'
        ? <ComboChart {...ordersCombo} />
        : <SmallMultiples {...regionalMultiples} />,
  )
  return () => root.dispose()
}
