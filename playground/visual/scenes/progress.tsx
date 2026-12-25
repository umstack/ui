import { Progress } from '@umstack/react'
import { col, Col, colors, each, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      {colors.map(color => <Progress key={color} label={color} color={color} value={60} showValueLabel />)}
      {sizes.map(size => <Progress key={size} label={size} size={size} value={30} radius="none" />)}
      <Progress label="Striped" value={70} striped />
    </Col>
  ),
  web: col(
    each(colors, color => `<um-progress label="${color}" color="${color}" value="60" show-value-label></um-progress>`),
    each(sizes, size => `<um-progress label="${size}" size="${size}" value="30" radius="none"></um-progress>`),
    '<um-progress label="Striped" value="70" striped></um-progress>',
  ),
} satisfies Scene
