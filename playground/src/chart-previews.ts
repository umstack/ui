import { enrollment, revenue, workload } from './catalog-example-data'
import { extendedBarSections, extendedLineSections, mountRemix, remixSection } from './charts-bars-previews'
import { section, showcase } from './showcase'

const json = (value: unknown) => JSON.stringify(value).replaceAll('&', '&amp;').replaceAll("'", '&#39;')
const frame = (content: string) => `<div style="inline-size:100%;max-inline-size:44rem">${content}</div>`
const cartesian = (tag: string, { label, description, categories, series }: typeof enrollment, attributes = '') => frame(
  `<${tag} label="${label}" description="${description}" categories='${json(categories)}' series='${json(series)}' ${attributes}></${tag}>`)

export function lineChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Several series with a missing month', cartesian('um-line-chart', enrollment)),
    section('Axis fitted to the data', frame(`<um-line-chart label="Average grade" height="200" zero-baseline="false"
      categories='["2022","2023","2024","2025","2026"]' series='[{"name":"Average grade","values":[81.2,82.6,82.1,84.4,85]}]'></um-line-chart>`)),
    section('One point and no data', `
      ${frame(`<um-line-chart label="First week" height="180" categories='["Week 1"]' series='[{"name":"Visits","values":[42]}]'></um-line-chart>`)}
      ${frame('<um-line-chart label="Next semester" height="180"></um-line-chart>')}`),
    ...extendedLineSections(),
    remixSection,
  )
  return mountRemix(container, 'line-chart')
}

export function barChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Grouped series with negative values', cartesian('um-bar-chart', revenue)),
    ...extendedBarSections(),
    section('Long category names', frame(`<um-bar-chart label="Students by faculty"
      categories='["Faculty of Computer Science and Cybernetics","Faculty of Economics","Institute of International Relations","Educational and Scientific Institute of Law"]'
      series='[{"name":"Students","values":[1840,1320,960,1475]}]'></um-bar-chart>`)),
    section('Localized numbers and text', frame('<um-bar-chart id="chart-localized" locale="uk" label="Надходження за квартал"></um-bar-chart>')),
    remixSection,
  )
  const localized = container.querySelector('um-bar-chart#chart-localized')
  if (localized) {
    Object.assign(localized, {
      categories: ['I', 'II', 'III', 'IV'],
      series: [{ name: 'Гривні', values: [125000.5, 98000, 143200, 171900] }],
      labels: {
        dataTable: 'Таблиця даних',
        category: 'Квартал',
        explore: 'Переглянути значення',
        summary: ({ min, max }: { min?: string; max?: string }) => `Стовпчикова діаграма, значення від ${min} до ${max}`,
      },
    })
  }
  return mountRemix(container, 'bar-chart')
}

export function donutChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Shares of a total', `<um-donut-chart label="${workload.label}" description="${workload.description}" items='${json(workload.items)}'></um-donut-chart>`),
    section('Values without a share', `<um-donut-chart label="Budget" hide-total size="200"
      items='[{"label":"Salaries","value":620},{"label":"Equipment","value":180},{"label":"Refunds","value":-40},{"label":"Travel","value":null}]'></um-donut-chart>`),
  )
}
