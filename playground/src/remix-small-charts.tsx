import { CalendarHeatmap, Heatmap, Sparkline } from '@umstack/remix/chart'
import { applications, libraryVisits, roomLoad } from './catalog-example-data'
import { mountRemixWithI18n } from './remix-i18n'

export type SmallChartKind = 'sparkline' | 'heatmap' | 'calendar-heatmap'

export function mountRemixSmallChart(container: HTMLElement, kind: SmallChartKind) {
  return mountRemixWithI18n(container, () => kind === 'sparkline' ? <Sparkline {...applications} dataTable />
    : kind === 'heatmap' ? <Heatmap {...roomLoad} />
      : <CalendarHeatmap {...libraryVisits} />)
}
