import { CurrencyPicker } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <CurrencyPicker key={variant} label={variant} variant={variant} defaultValue="UAH" />)}
      {sizes.map(size => <CurrencyPicker key={size} label={size} size={size} defaultValue="EUR" />)}
      <CurrencyPicker label="Empty" description="Billing currency" required />
      <CurrencyPicker label="Invalid" defaultValue="UAH" errorMessage="Not supported for this account." />
      <CurrencyPicker label="Disabled" defaultValue="UAH" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-currency-picker full-width label="${variant}" variant="${variant}" default-value="UAH"></um-currency-picker>`),
    each(sizes, size => `<um-currency-picker full-width label="${size}" size="${size}" default-value="EUR"></um-currency-picker>`),
    '<um-currency-picker full-width label="Empty" description="Billing currency" required></um-currency-picker>',
    '<um-currency-picker full-width label="Invalid" default-value="UAH" error-message="Not supported for this account."></um-currency-picker>',
    '<um-currency-picker full-width label="Disabled" default-value="UAH" disabled></um-currency-picker>',
  ),
} satisfies Scene
