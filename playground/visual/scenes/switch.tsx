import { Switch } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{colors.map(color => <Switch key={color} color={color} defaultChecked>{color}</Switch>)}</Row>
      <Row>
        {sizes.map(size => <Switch key={size} size={size}>{size}</Switch>)}
        <Switch disabled>Disabled</Switch>
        <Switch defaultChecked disabled>Disabled on</Switch>
      </Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-switch color="${color}" checked>${color}</um-switch>`)),
    row(
      each(sizes, size => `<um-switch size="${size}">${size}</um-switch>`),
      '<um-switch disabled>Disabled</um-switch>',
      '<um-switch checked disabled>Disabled on</um-switch>',
    ),
  ),
} satisfies Scene
