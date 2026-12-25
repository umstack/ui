import { AreaChart, BarChart, ComboChart, LineChart, SmallMultiples } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const quarters = ['Q1', 'Q2', 'Q3', 'Q4']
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
const weeks = ['W1', 'W2', 'W3', 'W4']
const areaSeries = [
  { name: 'Organic', values: [320, 360, 390, 440] },
  { name: 'Partners', values: [140, 155, 165, 195] },
]
const comboSeries = [
  { name: 'Applications', type: 'bar' as const, values: [420, 510, 480, 560] },
  { name: 'Conversion', type: 'line' as const, axis: 'secondary' as const, values: [14.2, 16.8, 15.9, 18.4] },
]
const targets = [{ label: 'SLA limit', value: 220 }]
const ranges = [{ label: 'Healthy zone', from: 100, to: 170 }]
const comparison = {
  label: 'Last year',
  categories: ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025'],
  series: [{ name: 'Latency', values: [115, 155, 180, 160] }],
}
const multiplesPanels = [
  { key: 'kyiv', label: 'Kyiv', series: [{ name: 'Online', values: [180, 210, 240, 260] }] },
  { key: 'lviv', label: 'Lviv', series: [{ name: 'Online', values: [60, 75, 85, 95] }] },
]

export default {
  react: () => (
    <Col>
      <BarChart label="Stacked revenue" layout="stacked" categories={quarters} series={stackedSeries} height={200} />
      <BarChart label="Channel share" layout="percent" categories={quarters} series={percentSeries} height={200} />
      <AreaChart label="Active learners" stacked categories={weeks} series={areaSeries} height={200} />
      <ComboChart
        label="Applications and conversion"
        primaryAxisLabel="Applications"
        secondaryAxisLabel="Conversion (%)"
        categories={quarters}
        series={comboSeries}
        height={200}
      />
      <LineChart
        label="Latency vs last year"
        categories={quarters}
        series={[{ name: 'Latency', values: [135, 162, 195, 148] }]}
        targets={targets}
        ranges={ranges}
        comparison={comparison}
        height={200}
      />
      <SmallMultiples label="Campus revenue" type="bar" categories={quarters} panels={multiplesPanels} height={150} />
    </Col>
  ),
  web: col(
    `<um-bar-chart label="Stacked revenue" layout="stacked" categories='${JSON.stringify(quarters)}' series='${JSON.stringify(stackedSeries)}' height="200"></um-bar-chart>`,
    `<um-bar-chart label="Channel share" layout="percent" categories='${JSON.stringify(quarters)}' series='${JSON.stringify(percentSeries)}' height="200"></um-bar-chart>`,
    `<um-area-chart label="Active learners" stacked categories='${JSON.stringify(weeks)}' series='${JSON.stringify(areaSeries)}' height="200"></um-area-chart>`,
    `<um-combo-chart label="Applications and conversion" primary-axis-label="Applications" secondary-axis-label="Conversion (%)" categories='${JSON.stringify(quarters)}' series='${JSON.stringify(comboSeries)}' height="200"></um-combo-chart>`,
    `<um-line-chart label="Latency vs last year" categories='${JSON.stringify(quarters)}' series='[{"name":"Latency","values":[135,162,195,148]}]' targets='${JSON.stringify(targets)}' ranges='${JSON.stringify(ranges)}' comparison='${JSON.stringify(comparison)}' height="200"></um-line-chart>`,
    `<um-small-multiples label="Campus revenue" type="bar" categories='${JSON.stringify(quarters)}' panels='${JSON.stringify(multiplesPanels)}' height="150"></um-small-multiples>`,
  ),
} satisfies Scene
