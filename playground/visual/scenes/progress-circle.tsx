import { ProgressCircle } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{colors.map(color => <ProgressCircle key={color} label={color} color={color} value={60} />)}</Row>
      <Row>{sizes.map(size => <ProgressCircle key={size} label={size} size={size} value={30}>30</ProgressCircle>)}</Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-progress-circle label="${color}" color="${color}" value="60"></um-progress-circle>`)),
    row(each(sizes, size => `<um-progress-circle label="${size}" size="${size}" value="30">30</um-progress-circle>`)),
  ),
} satisfies Scene
