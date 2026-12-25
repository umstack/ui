import { BarChart, DonutChart, LineChart } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const months = ['September', 'October', 'November']
const courses = [{ name: 'Day courses', values: [320, 342, 338] }, { name: 'Online courses', values: [210, null, 262] }]
const quarters = ['Q1', 'Q2']
const balance = [{ name: 'Tuition', values: [420, 380] }, { name: 'Operating result', values: [60, -35] }]
const teaching = [{ label: 'Lectures', value: 64 }, { label: 'Seminars', value: 48 }, { label: 'Labs', value: 20 }]

export default {
  react: () => (
    <Col>
      <LineChart label="Course enrollment" description="Students per month" categories={months} series={courses} height={200} />
      <BarChart label="Balance by quarter" categories={quarters} series={balance} height={200} />
      <DonutChart label="Teaching load" description="Hours in the autumn semester" items={teaching} size={180} />
      <LineChart label="No values yet" categories={[]} series={[]} height={120} />
    </Col>
  ),
  web: col(
    `<um-line-chart label="Course enrollment" description="Students per month" categories='${JSON.stringify(months)}' series='${JSON.stringify(courses)}' height="200"></um-line-chart>`,
    `<um-bar-chart label="Balance by quarter" categories='${JSON.stringify(quarters)}' series='${JSON.stringify(balance)}' height="200"></um-bar-chart>`,
    `<um-donut-chart label="Teaching load" description="Hours in the autumn semester" items='${JSON.stringify(teaching)}' size="180"></um-donut-chart>`,
    '<um-line-chart label="No values yet" categories="[]" series="[]" height="120"></um-line-chart>',
  ),
} satisfies Scene
