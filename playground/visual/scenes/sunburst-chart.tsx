import { SunburstChart } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const items = [
  { label: 'Teaching', children: [{ label: 'Salaries', value: 60 }, { label: 'Materials', value: 12 }] },
  { label: 'Campus', children: [{ label: 'Heating', value: 14 }, { label: 'Repairs', value: 9 }] },
  { label: 'Research', value: 25 },
]

export default {
  react: () => (
    <Col>
      <SunburstChart label="University spending" size={280} exportable items={items} />
    </Col>
  ),
  web: col(
    `<um-sunburst-chart label="University spending" size="280" exportable items='${JSON.stringify(items)}'></um-sunburst-chart>`,
  ),
} satisfies Scene
