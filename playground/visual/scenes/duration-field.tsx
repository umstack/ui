import { DurationField } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <DurationField key={variant} label={variant} variant={variant} defaultValue="PT1H30M" />)}
      {sizes.map(size => <DurationField key={size} label={size} size={size} variant="bordered" defaultValue="PT45M" />)}
      <DurationField label="With error" variant="bordered" defaultValue="PT10M" errorMessage="Minimum is 15 minutes" />
      <DurationField label="Disabled" variant="bordered" defaultValue="PT2H" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-duration-field label="${variant}" variant="${variant}" default-value="PT1H30M"></um-duration-field>`),
    each(sizes, size => `<um-duration-field label="${size}" size="${size}" variant="bordered" default-value="PT45M"></um-duration-field>`),
    '<um-duration-field label="With error" variant="bordered" default-value="PT10M" error-message="Minimum is 15 minutes"></um-duration-field>',
    '<um-duration-field label="Disabled" variant="bordered" default-value="PT2H" disabled></um-duration-field>',
  ),
} satisfies Scene
