import type { ChartLabels, ChartSeries, DonutChartItem } from '@umstack/core'
import type { ScreenProps } from '../screen'
import { mountScreenFrame, node, onDetail } from '../web-screen'
import { chartLabels, dashboardTexts, describeDashboard, loadDashboard, type DashboardData, type DashboardPeriod } from './dashboard'

interface ChartData {
  categories?: string[]
  series?: ChartSeries[]
  items?: DonutChartItem[]
  labels: Partial<ChartLabels>
}

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountDashboardScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadDashboard }: ScreenProps<DashboardData> = {}): () => void {
  const texts = dashboardTexts[locale]
  const labels = chartLabels[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      const cards = node('div', { class: 'screen-grid' })
      const charts = node('div', { class: 'screen-grid screen-grid-wide' })
      const period = node('um-select', { label: texts.period, options: JSON.stringify(texts.periods), value: 'week' })
      const chart = (tag: string, label: string, values: ChartData) =>
        Object.assign(node(tag, { label, locale, height: values.series && '240' }), values)

      const show = (value: DashboardPeriod) => {
        const { categories } = data[value]
        const view = describeDashboard(data[value], locale)
        cards.replaceChildren(...view.cards.map(({ label, value, trend, tone }) => node('um-stat', { label, value, trend, tone })))
        charts.replaceChildren(
          chart('um-line-chart', texts.visitsTitle, { categories, series: view.visits, labels }),
          chart('um-bar-chart', texts.finishedTitle, { categories, series: view.finished, labels }),
          chart('um-donut-chart', texts.formatsTitle, { items: view.formats, labels }))
      }
      onDetail<{ value: DashboardPeriod }>(period, 'um-selection-change', ({ value }) => show(value))
      show('week')
      return [node('div', { class: 'screen-row' }, period), cards, charts]
    },
  })
  return frame.remove
}
