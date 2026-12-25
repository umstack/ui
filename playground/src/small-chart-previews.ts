import type { ChartLabels, ChartSummary, ChartValue } from '@umstack/core'
import type { UmCalendarHeatmap, UmHeatmap, UmSparkline } from '@umstack/web'
import { applications, libraryVisits, roomLoad } from './catalog-example-data'
import type { SmallChartKind } from './remix-small-charts'
import { item, section, showcase } from './showcase'

const json = (value: unknown) => JSON.stringify(value).replaceAll('&', '&amp;').replaceAll("'", '&#39;')
const frame = (content: string) => `<div style="inline-size:100%;max-inline-size:44rem">${content}</div>`
const remixSection = section('Remix', frame('<div data-remix-demo></div>'))

function mountRemix(container: HTMLElement, kind: SmallChartKind) {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-small-charts').then(({ mountRemixSmallChart }) => {
    if (!disposed) dispose = mountRemixSmallChart(container.querySelector<HTMLElement>('[data-remix-demo]')!, kind)
  })
  return () => { disposed = true; dispose?.() }
}

const plural = new Intl.PluralRules('uk')
const count = (value: number, one: string, few: string, many: string) =>
  `${value} ${{ one, few }[plural.select(value) as 'one' | 'few'] ?? many}`

/** One set of labels serves every chart of an application. */
const ukrainian: Partial<ChartLabels> = {
  dataTable: 'Таблиця даних',
  empty: 'Немає даних для показу',
  missing: 'Немає даних',
  category: 'День',
  date: 'Дата',
  value: 'Значення',
  explore: 'Переглянути значення',
  summary: ({ type, series, points, min, max, first, last, missing }: ChartSummary) => [
    type === 'sparkline' ? `Динаміка: ${count(points, 'значення', 'значення', 'значень')}, перше ${first}, останнє ${last}`
      : type === 'calendar' ? `Календарна теплова карта, ${first} – ${last}`
        : `Теплова карта: ${count(series, 'рядок', 'рядки', 'рядків')}, ${count(points, 'стовпець', 'стовпці', 'стовпців')}`,
    min === undefined ? '' : `значення від ${min} до ${max}`,
    missing ? `без даних: ${missing}` : '',
  ].filter(Boolean).join(', '),
}

const programmes: { name: string; values: ChartValue[]; total: string }[] = [
  { name: 'Computer science', values: [32, 41, 38, 52, 60, 71, 68, 84], total: '446' },
  { name: 'Economics', values: [45, 44, 46, 43, 47, 45, 44, 46], total: '360' },
  { name: 'International law', values: [38, 35, null, null, 24, 20, 18, 12], total: '147' },
  { name: 'Philology', values: [6, 4, 0, 0, 3, 8, 11, 9], total: '41' },
]

export function sparklinePreview(container: HTMLElement) {
  const cell = 'padding:0.5rem 0.75rem;border-block-end:1px solid var(--um-divider);text-align:start'
  container.innerHTML = showcase(
    section('In a table, on one shared scale', `<div role="group" aria-label="Applications by programme" tabindex="0" style="max-inline-size:100%;overflow-x:auto">
      <table style="border-collapse:collapse">
        <caption style="text-align:start;padding:0.5rem 0.75rem">Applications by programme, last 8 weeks</caption>
        <thead><tr>${['Programme', 'Trend', 'Total'].map(name => `<th scope="col" style="${cell}">${name}</th>`).join('')}</tr></thead>
        <tbody>${programmes.map(({ name, values, total }) => `<tr>
          <th scope="row" style="${cell};font-weight:400">${name}</th>
          <td style="${cell}"><um-sparkline label="${name}, applications per week" values='${json(values)}' min="0" max="90"></um-sparkline></td>
          <td style="${cell};font-variant-numeric:tabular-nums">${total}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>`),
    section('In a stat card, with a data table', `<um-stat label="Applications" value="282" trend="6 more than last week" direction="up" tone="primary" style="inline-size:100%;max-inline-size:20rem">
      <um-sparkline label="${applications.label}" values='${json(applications.values)}' categories='${json(applications.categories)}'
        data-table style="display:block;--sparkline-width:100%;--sparkline-height:3rem"></um-sparkline>
    </um-stat>`),
    section('Missing, zero, and negative values', [
      item('Gap in a line', '<um-sparkline label="Attendance" values="[4,6,5,null,null,7,9,8]"></um-sparkline>'),
      item('Zero and a missing bar', '<um-sparkline label="Late submissions" variant="bar" color="2" values="[3,0,5,null,2,0,6]"></um-sparkline>'),
      item('Negative bars', '<um-sparkline label="Balance" variant="bar" color="7" values="[4,2,-3,-5,1,6]"></um-sparkline>'),
      item('No data', '<um-sparkline label="Next semester"></um-sparkline>'),
    ].join('')),
    section('Localized numbers and text', '<um-sparkline id="sparkline-localized" locale="uk" label="Надходження" data-table style="--sparkline-width:12rem"></um-sparkline>'),
    remixSection,
  )
  Object.assign(container.querySelector<UmSparkline>('#sparkline-localized')!, {
    values: [12500.5, 9800, null, 17190], categories: ['I квартал', 'II квартал', 'III квартал', 'IV квартал'], labels: { ...ukrainian, category: 'Період' },
  })
  return mountRemix(container, 'sparkline')
}

export function heatmapPreview(container: HTMLElement) {
  const { label, description, rows, columns, values } = roomLoad
  container.innerHTML = showcase(
    section('Weekdays by hours', frame(`<um-heatmap label="${label}" description="${description}"
      rows='${json(rows)}' columns='${json(columns)}' values='${json(values)}'></um-heatmap>`)),
    section('Two buildings on one scale', ['Main building', 'Science building'].map((name, index) => `<div style="flex:1 1 18rem;min-inline-size:0">
      <um-heatmap label="${name}" color="3" min="0" max="40" rows='["Mon","Tue","Wed"]' columns='["08:30","10:20","12:10","14:00"]'
        values='${json(index ? [[2, 9, 11, 5], [4, 8, 0, 3], [0, 6, 7, 1]] : [[21, 38, 40, 27], [18, 35, 39, 30], [24, 40, 37, 22]])}'></um-heatmap>
    </div>`).join('')),
    section('Localized numbers and text', frame('<um-heatmap id="heatmap-localized" locale="uk" color="7" label="Середня відвідуваність"></um-heatmap>')),
    section('No data', frame(`<um-heatmap label="Next semester" rows='["Mon","Tue"]' columns='["08:30","10:20"]'></um-heatmap>`)),
    remixSection,
  )
  Object.assign(container.querySelector<UmHeatmap>('#heatmap-localized')!, {
    rows: ['Понеділок', 'Вівторок', 'Середа'],
    columns: ['1 пара', '2 пара', '3 пара', '4 пара'],
    values: [[0.62, 0.91, 0.88, 0.7], [0.58, 0.86, null, 0.66], [0.71, 0.94, 0.9, 0.52]],
    formatValue: (value: number) => new Intl.NumberFormat('uk', { style: 'percent' }).format(value),
    labels: ukrainian,
  })
  return mountRemix(container, 'heatmap')
}

export function calendarHeatmapPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('A calendar year', frame(`<um-calendar-heatmap id="calendar-heatmap-year" label="${libraryVisits.label}"
      description="${libraryVisits.description}" year="${libraryVisits.year}"></um-calendar-heatmap>`)),
    section('One semester, from Monday', `<div style="inline-size:100%;max-inline-size:26rem"><um-calendar-heatmap label="Submitted assignments"
      start="2026-09-01" end="2026-12-31" first-day-of-week="mon" color="6" row-height="20"
      items='${json(Array.from({ length: 80 }, (_, index) => ({ date: new Date(Date.UTC(2026, 8, index + 1)).toISOString().slice(0, 10), value: index % 7 > 4 ? 0 : (index * 5) % 13 })))}'></um-calendar-heatmap></div>`),
    section('Localized dates and text', frame('<um-calendar-heatmap id="calendar-heatmap-localized" locale="uk" color="3" label="Відвідування бібліотеки" start="2026-01-01" end="2026-06-30"></um-calendar-heatmap>')),
    remixSection,
  )
  container.querySelector<UmCalendarHeatmap>('#calendar-heatmap-year')!.items = libraryVisits.items
  Object.assign(container.querySelector<UmCalendarHeatmap>('#calendar-heatmap-localized')!, { items: libraryVisits.items, labels: ukrainian })
  return mountRemix(container, 'calendar-heatmap')
}
