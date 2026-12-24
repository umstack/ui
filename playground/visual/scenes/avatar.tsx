import { Avatar } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

const radii = ['none', 'sm', 'md', 'lg', 'full'] as const

export default {
  react: () => (
    <Col>
      <Row>{colors.map(color => <Avatar key={color} name={color} color={color} bordered />)}</Row>
      <Row>
        {sizes.map(size => <Avatar key={size} name="Ada Lovelace" size={size} />)}
        {radii.map(radius => <Avatar key={radius} name={radius} color="primary" radius={radius} />)}
        <Avatar src="/avatar-demo.svg" alt="Portrait" size="lg" />
        <Avatar name="Disabled" disabled />
      </Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-avatar name="${color}" color="${color}" bordered></um-avatar>`)),
    row(
      each(sizes, size => `<um-avatar name="Ada Lovelace" size="${size}"></um-avatar>`),
      each(radii, radius => `<um-avatar name="${radius}" color="primary" radius="${radius}"></um-avatar>`),
      '<um-avatar src="/avatar-demo.svg" alt="Portrait" size="lg"></um-avatar>',
      '<um-avatar name="Disabled" disabled></um-avatar>',
    ),
  ),
} satisfies Scene
