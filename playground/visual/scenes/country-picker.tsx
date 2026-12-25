import { CountryPicker } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <CountryPicker key={variant} label={variant} variant={variant} defaultValue="UA" />)}
      {sizes.map(size => <CountryPicker key={size} label={size} size={size} defaultValue="PL" />)}
      <CountryPicker label="Empty" description="Select country of residence" required />
      <CountryPicker label="Invalid" defaultValue="UA" errorMessage="Shipping is unavailable here." />
      <CountryPicker label="Disabled" defaultValue="UA" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-country-picker full-width label="${variant}" variant="${variant}" default-value="UA"></um-country-picker>`),
    each(sizes, size => `<um-country-picker full-width label="${size}" size="${size}" default-value="PL"></um-country-picker>`),
    '<um-country-picker full-width label="Empty" description="Select country of residence" required></um-country-picker>',
    '<um-country-picker full-width label="Invalid" default-value="UA" error-message="Shipping is unavailable here."></um-country-picker>',
    '<um-country-picker full-width label="Disabled" default-value="UA" disabled></um-country-picker>',
  ),
} satisfies Scene
