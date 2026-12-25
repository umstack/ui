import { Input } from '@umstack/react'
import { colors, each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const placements = ['outside', 'outside-left'] as const

export default {
  own: ['web'],
  react: () => (
    <Pair>
      {variants.map(variant => <Input key={variant} variant={variant} label={variant} defaultValue="Algebra" />)}
      {colors.map(color => <Input key={color} color={color} label={color} defaultValue="Algebra" />)}
      {sizes.map(size => <Input key={size} size={size} label={size} />)}
      {placements.map(placement => <Input key={placement} labelPlacement={placement} label={placement} placeholder="Course title" />)}
      <Input label="Helped" description="Shown to students" required />
      <Input label="Invalid" defaultValue="?" errorMessage="Enter a title" />
      <Input label="Disabled" defaultValue="Algebra" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-input variant="${variant}" label="${variant}" value="Algebra"></um-input>`),
    each(colors, color => `<um-input color="${color}" label="${color}" value="Algebra"></um-input>`),
    each(sizes, size => `<um-input size="${size}" label="${size}"></um-input>`),
    each(placements, placement => `<um-input label-placement="${placement}" label="${placement}" placeholder="Course title"></um-input>`),
    '<um-input label="Helped" description="Shown to students" required></um-input>',
    '<um-input label="Invalid" value="?" error-message="Enter a title"></um-input>',
    '<um-input label="Disabled" value="Algebra" disabled></um-input>',
  ),
} satisfies Scene
