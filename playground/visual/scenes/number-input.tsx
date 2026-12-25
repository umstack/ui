import { NumberInput } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <NumberInput key={variant} variant={variant} label={variant} defaultValue="5" />)}
      {sizes.map(size => <NumberInput key={size} size={size} label={size} defaultValue="5" />)}
      <NumberInput label="No stepper" defaultValue="5" hideStepper />
      <NumberInput label="Invalid" defaultValue="99" errorMessage="Choose 1 to 30" />
      <NumberInput label="Disabled" defaultValue="5" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-number-input variant="${variant}" label="${variant}" value="5"></um-number-input>`),
    each(sizes, size => `<um-number-input size="${size}" label="${size}" value="5"></um-number-input>`),
    '<um-number-input label="No stepper" value="5" hide-stepper></um-number-input>',
    '<um-number-input label="Invalid" value="99" error-message="Choose 1 to 30"></um-number-input>',
    '<um-number-input label="Disabled" value="5" disabled></um-number-input>',
  ),
} satisfies Scene
