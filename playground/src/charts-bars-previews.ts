import type { ChartLabels, ChartSummary } from '@umstack/core'
import type { UmAreaChart, UmComboChart, UmSmallMultiples } from '@umstack/web'
import { ordersCombo, regionalMultiples, trafficArea } from './catalog-example-data'
import type { ChartsBarsKind } from './remix-charts-bars'
import { section, showcase } from './showcase'

const json = (value: unknown) => JSON.stringify(value).replaceAll('&', '&amp;').replaceAll("'", '&#39;')
const frame = (content: string) => `<div style="inline-size:100%;max-inline-size:44rem">${content}</div>`
export const remixSection = section('Remix', frame('<div data-remix-demo></div>'))

export function mountRemix(container: HTMLElement, kind: ChartsBarsKind) {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-charts-bars').then(({ mountRemixChartsBars }) => {
    if (!disposed) dispose = mountRemixChartsBars(container.querySelector<HTMLElement>('[data-remix-demo]')!, kind)
  })
  return () => { disposed = true; dispose?.() }
}

const plural = new Intl.PluralRules('uk')
export const count = (value: number, one: string, few: string, many: string) =>
  `${value} ${{ one, few }[plural.select(value) as 'one' | 'few'] ?? many}`
const kindsUk: Partial<Record<ChartSummary['type'], string>> = {
  line: 'Лінійна діаграма', bar: 'Стовпчикова діаграма', area: 'Діаграма з областями', combo: 'Комбінована діаграма',
}

export const ukLabels: Partial<ChartLabels> = {
  dataTable: 'Таблиця даних',
  empty: 'Немає даних для показу',
  missing: 'Немає даних',
  category: 'Період',
  total: 'Разом',
  explore: 'Переглянути значення',
  previousPeriod: 'Минулий період',
  change: 'Зміна',
  primaryAxis: 'Основна вісь',
  secondaryAxis: 'Додаткова вісь',
  compareTitle: (current, previous) => `${current} і ${previous}`,
  summary: ({ type, series, points, min, max, primaryAxisLabel, secondaryAxisLabel, secondaryMin, secondaryMax }) => [
    `${kindsUk[type]}: ${count(series, 'ряд', 'ряди', 'рядів')}, ${count(points, 'період', 'періоди', 'періодів')}`,
    min === undefined ? '' : `${primaryAxisLabel ?? 'значення'} від ${min} до ${max}`,
    secondaryMin === undefined ? '' : `${secondaryAxisLabel} від ${secondaryMin} до ${secondaryMax}`,
  ].filter(Boolean).join(', '),
}

export function extendedLineSections(): string[] {
  const targets = [{ label: 'SLA limit', value: 220 }]
  const ranges = [{ label: 'Healthy zone', from: 100, to: 170 }]
  const comparison = {
    label: 'Last year',
    categories: ['Sep 2025', 'Oct 2025', 'Nov 2025', 'Dec 2025'],
    series: [{ name: 'Course enrollment', values: [290, 315, 310, 340] }],
  }
  return [
    section('Target line and marked range', frame(`<um-line-chart label="API response time" description="Milliseconds (p95), with SLA target and healthy zone"
      categories='["Mon","Tue","Wed","Thu","Fri"]'
      series='[{"name":"Latency","values":[135,162,195,148,178]}]'
      targets='${json(targets)}'
      ranges='${json(ranges)}'></um-line-chart>`)),
    section('Comparison with the previous period', frame(`<um-line-chart label="Monthly enrollment vs last year" description="Aligned by position with signed difference in readout and table"
      categories='["Sep","Oct","Nov","Dec"]'
      series='[{"name":"Course enrollment","values":[320,342,338,390]}]'
      comparison='${json(comparison)}'></um-line-chart>`)),
  ]
}

export function extendedBarSections(): string[] {
  const stackedSeries = [
    { name: 'Online', values: [120, 150, null, -30] },
    { name: 'Campus', values: [80, -25, 110, 0] },
    { name: 'Corporate', values: [60, 75, 90, -20] },
  ]
  const percentSeries = [
    { name: 'Online', values: [120, 150, 90, 180] },
    { name: 'Campus', values: [80, -20, 60, 90] },
    { name: 'Corporate', values: [50, 50, null, 30] },
  ]
  const barComparison = {
    label: 'Previous year',
    series: [{ name: 'Tuition', values: [360, 340, 410, 450] }],
  }
  return [
    section('Stacked bars (diverging around zero with missing values)', frame(`<um-bar-chart label="Net revenue by channel" description="Positive values stack upward, negative downward; Q3 Online is missing"
      layout="stacked"
      categories='["Q1","Q2","Q3","Q4"]'
      series='${json(stackedSeries)}'
      targets='[{"label":"Quarterly target","value":220}]'></um-bar-chart>`)),
    section('100%-stacked bars (positive shares)', frame(`<um-bar-chart label="Channel share of positive revenue" description="Negative and missing values take no share but stay in readout and table"
      layout="percent"
      categories='["Q1","Q2","Q3","Q4"]'
      series='${json(percentSeries)}'></um-bar-chart>`)),
    section('Comparison with the previous period', frame(`<um-bar-chart label="Quarterly tuition vs previous year"
      categories='["Q1","Q2","Q3","Q4"]'
      series='[{"name":"Tuition","values":[420,380,455,490]}]'
      comparison='${json(barComparison)}'></um-bar-chart>`)),
  ]
}

export function areaChartPreview(container: HTMLElement) {
  const comparison = {
    label: 'Previous month',
    series: [{ name: 'Active learners', values: [480, 510, 540, 520, 600] }],
  }
  container.innerHTML = showcase(
    section('Stacked area chart', frame(`<um-area-chart label="${trafficArea.label}" description="${trafficArea.description}" stacked
      categories='${json(trafficArea.categories)}' series='${json(trafficArea.series)}'></um-area-chart>`)),
    section('Single area with gap, target line, and marked range', frame(`<um-area-chart label="Daily library occupancy" description="Peak seats occupied; Wednesday sensor offline"
      categories='["Mon","Tue","Wed","Thu","Fri","Sat"]'
      series='[{"name":"Seats","values":[140,185,null,210,195,95]}]'
      targets='[{"label":"Comfort limit","value":200}]'
      ranges='[{"label":"Typical load","from":120,"to":180}]'></um-area-chart>`)),
    section('Comparison with the previous period', frame(`<um-area-chart label="Active learners vs previous month"
      categories='["Week 1","Week 2","Week 3","Week 4","Week 5"]'
      series='[{"name":"Active learners","values":[540,610,665,680,780]}]'
      comparison='${json(comparison)}'></um-area-chart>`)),
    section('Localized Ukrainian area chart', frame('<um-area-chart id="area-localized" locale="uk" stacked label="Активні слухачі за каналами"></um-area-chart>')),
    remixSection,
  )
  const localized = container.querySelector<UmAreaChart>('#area-localized')
  if (localized) {
    Object.assign(localized, {
      categories: ['Тиждень 1', 'Тиждень 2', 'Тиждень 3', 'Тиждень 4'],
      series: [
        { name: 'Органічний пошук', values: [320, 360, 390, 440] },
        { name: 'Партнери', values: [140, 160, 175, 200] },
      ],
      labels: ukLabels,
    })
  }
  return mountRemix(container, 'area-chart')
}

export function comboChartPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Bars and line on one shared axis (default)', frame(`<um-combo-chart label="Enrolled students vs plan" description="Both series share the left axis by default"
      categories='["Sep","Oct","Nov","Dec"]'
      series='[{"name":"Enrolled","type":"bar","values":[310,340,365,390]},{"name":"Plan","type":"line","values":[320,335,360,380]}]'></um-combo-chart>`)),
    section('Dual axes with clear labels and separate formatters', frame('<um-combo-chart id="combo-dual"></um-combo-chart>')),
    section('Localized Ukrainian combo chart', frame('<um-combo-chart id="combo-localized" locale="uk" label="Заявки та конверсія"></um-combo-chart>')),
    remixSection,
  )
  const dual = container.querySelector<UmComboChart>('#combo-dual')
  if (dual) {
    dual.setAttribute('label', ordersCombo.label)
    dual.setAttribute('description', ordersCombo.description ?? '')
    dual.setAttribute('primary-axis-label', ordersCombo.primaryAxisLabel ?? '')
    dual.setAttribute('secondary-axis-label', ordersCombo.secondaryAxisLabel ?? '')
    Object.assign(dual, {
      categories: ordersCombo.categories,
      series: ordersCombo.series,
      targets: ordersCombo.targets,
      ranges: [{ label: 'Healthy conversion', from: 14, to: 18, axis: 'secondary' as const }],
      formatSecondaryValue: ordersCombo.formatSecondaryValue,
    })
  }
  const localized = container.querySelector<UmComboChart>('#combo-localized')
  if (localized) {
    localized.setAttribute('primary-axis-label', 'Заявки')
    localized.setAttribute('secondary-axis-label', 'Конверсія (%)')
    Object.assign(localized, {
      categories: ['Вер', 'Жов', 'Лис', 'Гру'],
      series: [
        { name: 'Заявки', type: 'bar' as const, values: [420, 510, 480, 560] },
        { name: 'Конверсія', type: 'line' as const, axis: 'secondary' as const, values: [14.2, 16.8, 15.9, 18.4] },
      ],
      formatSecondaryValue: (v: number) => `${v}%`,
      labels: ukLabels,
    })
  }
  return mountRemix(container, 'combo-chart')
}

export function smallMultiplesPreview(container: HTMLElement) {
  container.innerHTML = showcase(
    section('Several bar charts sharing one scale', frame('<um-small-multiples id="multiples-main"></um-small-multiples>')),
    section('Stacked area small multiples', frame(`<um-small-multiples label="Support load by team" description="Tickets per week on one unified scale"
      type="area" stacked height="160"
      categories='["W1","W2","W3","W4"]'
      panels='${json([
        { key: 'billing', label: 'Billing', series: [{ name: 'Email', values: [40, 52, 48, 60] }, { name: 'Chat', values: [25, 30, 28, 35] }] },
        { key: 'tech', label: 'Technical', series: [{ name: 'Email', values: [90, 110, 105, 130] }, { name: 'Chat', values: [70, 85, 80, 95] }] },
        { key: 'onboarding', label: 'Onboarding', series: [{ name: 'Email', values: [18, 22, 20, 26] }, { name: 'Chat', values: [12, 15, 14, 18] }] },
      ])}'></um-small-multiples>`)),
    section('Localized Ukrainian small multiples', frame('<um-small-multiples id="multiples-localized" locale="uk" type="line" label="Набір за факультетами"></um-small-multiples>')),
    remixSection,
  )
  const main = container.querySelector<UmSmallMultiples>('#multiples-main')
  if (main) {
    main.setAttribute('label', regionalMultiples.label)
    main.setAttribute('description', regionalMultiples.description ?? '')
    main.setAttribute('type', regionalMultiples.type ?? 'bar')
    Object.assign(main, {
      categories: regionalMultiples.categories,
      panels: regionalMultiples.panels,
      targets: regionalMultiples.targets,
    })
  }
  const localized = container.querySelector<UmSmallMultiples>('#multiples-localized')
  if (localized) {
    Object.assign(localized, {
      categories: ['I кв.', 'II кв.', 'III кв.'],
      panels: [
        { key: 'cs', label: 'Комп’ютерні науки', series: [{ name: 'Студенти', values: [210, 240, 265] }] },
        { key: 'econ', label: 'Економіка', series: [{ name: 'Студенти', values: [120, 135, 130] }] },
        { key: 'law', label: 'Право', series: [{ name: 'Студенти', values: [85, 92, 98] }] },
      ],
      labels: ukLabels,
    })
  }
  return mountRemix(container, 'small-multiples')
}
