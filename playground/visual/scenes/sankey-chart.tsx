import { SankeyChart } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const links = [
  { source: 'Website', target: 'Applied', value: 420 },
  { source: 'School visits', target: 'Applied', value: 260 },
  { source: 'Applied', target: 'Interview', value: 390 },
  { source: 'Applied', target: 'Rejected', value: 290 },
  { source: 'Interview', target: 'Applied', value: 12 },
]

export default {
  react: () => (
    <Col>
      <SankeyChart label="Applicants" height={240} zoomable exportable links={links} />
    </Col>
  ),
  web: col(
    `<um-sankey-chart label="Applicants" height="240" zoomable exportable links='${JSON.stringify(links)}'></um-sankey-chart>`,
  ),
} satisfies Scene
