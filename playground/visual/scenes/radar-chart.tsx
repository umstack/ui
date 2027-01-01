import { RadarChart } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const categories = ['Price', 'Quality', 'Delivery', 'Support', 'Warranty']
const series = [
  { name: 'Nova', values: [82, 64, 91, 70, 58] },
  { name: 'Orion', values: [61, 88, null, 79, 84] },
]

export default {
  react: () => (
    <Col>
      <RadarChart label="Supplier scores" height={260} exportable max={100} categories={categories} series={series} />
    </Col>
  ),
  web: col(
    `<um-radar-chart label="Supplier scores" height="260" exportable max="100" categories='${JSON.stringify(categories)}' series='${JSON.stringify(series)}'></um-radar-chart>`,
  ),
} satisfies Scene
