import { Slider } from '@umstack/react'
import { col, Col, colors, each, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      {colors.map(color => <Slider key={color} label={color} color={color} defaultValue={60} showValue />)}
      {sizes.map(size => <Slider key={size} label={size} size={size} color="primary" defaultValue={30} />)}
      <Slider label="Disabled" color="primary" defaultValue={50} disabled />
    </Col>
  ),
  web: col(
    each(colors, color => `<um-slider label="${color}" color="${color}" value="60" show-value></um-slider>`),
    each(sizes, size => `<um-slider label="${size}" size="${size}" color="primary" value="30"></um-slider>`),
    '<um-slider label="Disabled" color="primary" value="50" disabled></um-slider>',
  ),
} satisfies Scene
