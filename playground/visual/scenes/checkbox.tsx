import { Checkbox } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{colors.map(color => <Checkbox key={color} color={color} defaultChecked>{color}</Checkbox>)}</Row>
      <Row>
        {sizes.map(size => <Checkbox key={size} size={size}>{size}</Checkbox>)}
        <Checkbox indeterminate>Mixed</Checkbox>
        <Checkbox defaultChecked lineThrough>Done</Checkbox>
        <Checkbox disabled>Disabled</Checkbox>
        <Checkbox defaultChecked disabled>Disabled on</Checkbox>
      </Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-checkbox color="${color}" checked>${color}</um-checkbox>`)),
    row(
      each(sizes, size => `<um-checkbox size="${size}">${size}</um-checkbox>`),
      '<um-checkbox indeterminate>Mixed</um-checkbox>',
      '<um-checkbox checked line-through>Done</um-checkbox>',
      '<um-checkbox disabled>Disabled</um-checkbox>',
      '<um-checkbox checked disabled>Disabled on</um-checkbox>',
    ),
  ),
} satisfies Scene
