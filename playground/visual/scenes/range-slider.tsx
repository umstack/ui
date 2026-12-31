import { RangeSlider } from '@umstack/react'
import { colors, each, pair, Pair, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      {colors.map(color => <RangeSlider key={color} label={color} color={color} defaultValue={[20, 70]} showValue />)}
      {sizes.map(size => <RangeSlider key={size} label={size} size={size} defaultValue={[0, 100]} description="Per month" />)}
      <RangeSlider label="Disabled" disabled defaultValue={[50, 50]} />
    </Pair>
  ),
  web: pair(
    each(colors, color => `<um-range-slider label="${color}" color="${color}" default-value="[20,70]" show-value></um-range-slider>`),
    each(sizes, size => `<um-range-slider label="${size}" size="${size}" default-value="[0,100]" description="Per month"></um-range-slider>`),
    `<um-range-slider label="Disabled" disabled default-value="[50,50]"></um-range-slider>`,
  ),
} satisfies Scene
