import { Radio, RadioGroup } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Col>
      <Row>{colors.map(color => <RadioGroup key={color} aria-label={color} color={color} defaultValue="on"><Radio value="on">{color}</Radio></RadioGroup>)}</Row>
      <Row>{sizes.map(size => <RadioGroup key={size} aria-label={size} size={size}><Radio value="off">{size}</Radio></RadioGroup>)}</Row>
      <RadioGroup aria-label="Format" orientation="horizontal" defaultValue="online">
        <Radio value="online" description="Join from anywhere">Online</Radio>
        <Radio value="campus">On campus</Radio>
        <Radio value="closed" disabled>Closed</Radio>
      </RadioGroup>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-radio-group aria-label="${color}" color="${color}" value="on"><um-radio value="on">${color}</um-radio></um-radio-group>`)),
    row(each(sizes, size => `<um-radio-group aria-label="${size}" size="${size}"><um-radio value="off">${size}</um-radio></um-radio-group>`)),
    `<um-radio-group aria-label="Format" orientation="horizontal" value="online">
      <um-radio value="online" description="Join from anywhere">Online</um-radio>
      <um-radio value="campus">On campus</um-radio>
      <um-radio value="closed" disabled>Closed</um-radio>
    </um-radio-group>`,
  ),
} satisfies Scene
