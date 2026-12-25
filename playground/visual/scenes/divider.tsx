import { Divider } from '@umstack/react'
import { col, Col, row, Row, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      Above<Divider />Below<Divider color="primary" />
      <Row><span>Left</span><div style={{ blockSize: 24 }}><Divider orientation="vertical" /></div><span>Right</span></Row>
    </Col>
  ),
  web: col(
    'Above<um-divider></um-divider>Below<um-divider color="primary"></um-divider>',
    row('<span>Left</span><div style="block-size: 24px"><um-divider orientation="vertical"></um-divider></div><span>Right</span>'),
  ),
} satisfies Scene
