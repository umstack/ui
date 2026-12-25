import { createRoot } from '@remix-run/component'
import { CalendarHeatmap, Heatmap, Sparkline } from '@umstack/remix/chart'
import { applications, libraryVisits, roomLoad } from './catalog-example-data'

export type SmallChartKind = 'sparkline' | 'heatmap' | 'calendar-heatmap'

export function mountRemixSmallChart(container: HTMLElement, kind: SmallChartKind) {
  const root = createRoot(container)
  root.render(kind === 'sparkline' ? <Sparkline {...applications} dataTable />
    : kind === 'heatmap' ? <Heatmap {...roomLoad} />
      : <CalendarHeatmap {...libraryVisits} />)
  return () => root.dispose()
}
