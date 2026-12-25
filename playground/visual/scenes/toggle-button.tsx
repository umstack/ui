import { ToggleButton } from '@umstack/react'
import { col, Col, colors, each, row, Row, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <Row>{colors.map(color => <ToggleButton key={color} color={color} isSelected>{color}</ToggleButton>)}</Row>
      <Row>
        {sizes.map(size => <ToggleButton key={size} size={size}>{size}</ToggleButton>)}
        <ToggleButton variant="ghost">Ghost</ToggleButton>
        <ToggleButton disabled>Disabled</ToggleButton>
      </Row>
    </Col>
  ),
  web: col(
    row(each(colors, color => `<um-toggle-button color="${color}" selected>${color}</um-toggle-button>`)),
    row(
      each(sizes, size => `<um-toggle-button size="${size}">${size}</um-toggle-button>`),
      '<um-toggle-button variant="ghost">Ghost</um-toggle-button>',
      '<um-toggle-button disabled>Disabled</um-toggle-button>',
    ),
  ),
} satisfies Scene
