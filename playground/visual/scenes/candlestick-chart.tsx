import { CandlestickChart } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const items = [
  { label: '2 Mar', open: 142, high: 149, low: 140, close: 147 },
  { label: '3 Mar', open: 147, high: 151, low: 143, close: 144 },
  { label: '4 Mar', open: null, high: null, low: null, close: null },
  { label: '5 Mar', open: 144, high: 148, low: 141, close: 144 },
  { label: '6 Mar', open: 145, high: 156, low: 144, close: 155 },
]

export default {
  react: () => (
    <Col>
      <CandlestickChart label="Share price" height={240} zoomable exportable items={items} />
    </Col>
  ),
  web: col(
    `<um-candlestick-chart label="Share price" height="240" zoomable exportable items='${JSON.stringify(items)}'></um-candlestick-chart>`,
  ),
} satisfies Scene
