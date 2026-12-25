import { Link } from '@umstack/react'
import { col, Col, each, row, Row, sizes, type Scene } from '../scene'

const linkColors = ['primary', 'secondary', 'success', 'warning', 'danger', 'foreground'] as const

export default {
  react: () => (
    <Col>
      <Row>{linkColors.map(color => <Link key={color} href="#courses" color={color}>{color}</Link>)}</Row>
      <Row>
        {sizes.map(size => <Link key={size} href="#courses" size={size} underline="always">{size}</Link>)}
        <Link href="#courses" external showAnchorIcon>External</Link>
        <Link href="#courses" block>Block</Link>
        <Link href="#courses" disabled>Disabled</Link>
      </Row>
    </Col>
  ),
  web: col(
    row(each(linkColors, color => `<um-link href="#courses" color="${color}">${color}</um-link>`)),
    row(
      each(sizes, size => `<um-link href="#courses" size="${size}" underline="always">${size}</um-link>`),
      '<um-link href="#courses" external show-anchor-icon>External</um-link>',
      '<um-link href="#courses" block>Block</um-link>',
      '<um-link href="#courses" disabled>Disabled</um-link>',
    ),
  ),
} satisfies Scene
