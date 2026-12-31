import { FunnelChart, Gauge, Histogram, InteractiveChart, LiveChart, ScatterChart, Treemap } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const scores = [48, 55, 61, 66, 71, 74, 77, 81, 85, 89, 93, 97]
const scatterSeries = [
  { name: 'Computer science', points: [{ x: 4, y: 64, size: 10 }, { x: 8, y: 82, size: 18 }, { x: 12, y: 94, size: 22 }] },
  { name: 'Mathematics', points: [{ x: 5, y: 71, size: 12 }, { x: 9, y: 86, size: 16 }, { x: 13, y: 96, size: 24 }] },
]
const zones = [
  { from: 0, to: 60, label: 'Normal', color: 2 as const },
  { from: 60, to: 85, label: 'Elevated', color: 4 as const },
  { from: 85, to: 100, label: 'Critical', color: 5 as const },
]
const stages = [
  { label: 'Visits', value: 4200 },
  { label: 'Applied', value: 1680 },
  { label: 'Verified', value: 924 },
  { label: 'Enrolled', value: 630 },
]
const budget = [
  { label: 'Engineering', children: [{ label: 'Compute', value: 420 }, { label: 'Labs', value: 210 }] },
  { label: 'Research', children: [{ label: 'Library', value: 260 }, { label: 'Grants', value: 185 }] },
]
const liveCats = ['10:00', '10:05', '10:10', '10:15', '10:20']
const liveSeries = [
  { name: 'p50', values: [39, 41, 40, 43, 42] },
  { name: 'p95', values: [88, 92, 87, 94, 91] },
]

const months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb']
const applications = [{ name: 'Bachelor', values: [320, 180, 150, 110, 130, 148] }, { name: 'Master', values: [210, 120, 95, 70, 86, 97] }]

export default {
  react: () => (
    <Col>
      <Histogram label="Exam scores" values={scores} bins={4} min={40} max={100} height={180} zoomable exportable />
      <ScatterChart label="Study hours vs score" xLabel="Hours" yLabel="Score" series={scatterSeries} height={200} zoomable exportable />
      <Gauge label="Cluster load" value={74} min={0} max={100} unit="%" target={80} zones={zones} size={200} exportable />
      <FunnelChart label="Admissions funnel" stages={stages} height={200} exportable />
      <Treemap label="Faculty budget" items={budget} height={220} zoomable exportable />
      <LiveChart label="API latency" categories={liveCats} series={liveSeries} windowSize={8} height={180} zoomable exportable />
      <InteractiveChart type="bar" label="Applications" categories={months} series={applications} height={180} zoomable exportable />
    </Col>
  ),
  web: col(
    `<um-histogram label="Exam scores" values='${JSON.stringify(scores)}' bins="4" min="40" max="100" height="180" zoomable exportable></um-histogram>`,
    `<um-scatter-chart label="Study hours vs score" x-label="Hours" y-label="Score" series='${JSON.stringify(scatterSeries)}' height="200" zoomable exportable></um-scatter-chart>`,
    `<um-gauge label="Cluster load" value="74" min="0" max="100" unit="%" target="80" zones='${JSON.stringify(zones)}' size="200" exportable></um-gauge>`,
    `<um-funnel-chart label="Admissions funnel" stages='${JSON.stringify(stages)}' height="200" exportable></um-funnel-chart>`,
    `<um-treemap label="Faculty budget" items='${JSON.stringify(budget)}' height="220" zoomable exportable></um-treemap>`,
    `<um-live-chart label="API latency" categories='${JSON.stringify(liveCats)}' series='${JSON.stringify(liveSeries)}' window-size="8" height="180" zoomable exportable></um-live-chart>`,
    `<um-interactive-chart type="bar" label="Applications" categories='${JSON.stringify(months)}' series='${JSON.stringify(applications)}' height="180" zoomable exportable></um-interactive-chart>`,
  ),
} satisfies Scene
