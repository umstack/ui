import { Code } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{colors.map(color => <Code key={color} color={color}>{color}</Code>)}</Row>
      <Row>{sizes.map(size => <Code key={size} size={size}>pnpm test</Code>)}</Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-code color="${color}">${color}</um-code>`)),
    row(each(sizes, size => `<um-code size="${size}">pnpm test</um-code>`)),
  ),
} satisfies Scene
