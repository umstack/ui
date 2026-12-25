import type { ChartLabels, ChartSeries } from '@umstack/core'
import { formatDate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, table } from '../web-screen'
import { describeReport, loadReport, reportChartLabels, reportTexts, selectPeriod, type ReportData } from './report'
import './report.css'

type Chart = HTMLElement & { categories?: readonly string[]; series?: readonly ChartSeries[]; labels?: Partial<ChartLabels> }

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountReportScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadReport }: ScreenProps<ReportData> = {}): () => void {
  const texts = reportTexts[locale]
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      const article = node('article', { class: 'screen-stack screen-print' })
      const show = (value: string) => {
        const period = selectPeriod(data, value)
        const { cards, series, rows, totals } = describeReport(period, locale)
        const chart = node<Chart>('um-bar-chart', { label: texts.chart, height: '240', locale })
        chart.categories = texts.faculties
        chart.series = series
        chart.labels = reportChartLabels[locale]
        const strong = (text: string) => node('strong', {}, text)
        article.replaceChildren(
          heading(nextLevel(headingLevel), texts.heading(period.label)),
          node('p', { class: 'screen-text' }, texts.created(formatDate(locale, data.created))),
          node('div', { class: 'screen-grid' }, ...cards.map(({ label, value }) => node('um-stat', { label, value }))),
          chart,
          table(texts.table, [texts.course, texts.students, texts.finished, texts.grade], [
            ...rows.map(row => [row.course, row.students, row.finished, row.grade]),
            [strong(texts.total), strong(totals.students), strong(totals.finished), strong(totals.grade)],
          ]))
      }
      const period = node('um-select', { label: texts.period, options: JSON.stringify(data.periods), value: selectPeriod(data, '').value })
      onDetail<{ value: string }>(period, 'um-selection-change', ({ value }) => show(value))
      show('')
      return [
        node('div', { class: 'screen-row screen-row-end' }, period, button(texts.print, { color: 'primary' }, () => window.print())),
        article,
      ]
    },
  })
  return frame.remove
}
