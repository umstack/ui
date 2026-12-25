import { MoneyField } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const currencies = ['UAH', 'EUR', 'JPY'] as const

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <MoneyField key={variant} label={variant} variant={variant} locale="uk-UA" currency="UAH" defaultValue="1234.50" />)}
      {sizes.map(size => <MoneyField key={size} label={size} size={size} locale="en-US" currency="USD" defaultValue="1234.50" />)}
      <MoneyField label="Choose a currency" description="Paid by bank transfer" locale="uk-UA" currencies={currencies} defaultCurrency="EUR" defaultValue="99.99" required />
      <MoneyField label="No stepper" locale="en-US" currency="JPY" defaultValue="1200" hideStepper />
      <MoneyField label="Invalid" locale="en-US" currency="USD" defaultValue="5" errorMessage="Enter at least $10" />
      <MoneyField label="Disabled" locale="uk-UA" currencies={currencies} defaultCurrency="UAH" defaultValue="1234.50" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-money-field label="${variant}" variant="${variant}" locale="uk-UA" currency="UAH" default-value="1234.50"></um-money-field>`),
    each(sizes, size => `<um-money-field label="${size}" size="${size}" locale="en-US" currency="USD" default-value="1234.50"></um-money-field>`),
    `<um-money-field label="Choose a currency" description="Paid by bank transfer" locale="uk-UA" currencies="${currencies.join(' ')}" default-currency="EUR" default-value="99.99" required></um-money-field>`,
    '<um-money-field label="No stepper" locale="en-US" currency="JPY" default-value="1200" hide-stepper></um-money-field>',
    '<um-money-field label="Invalid" locale="en-US" currency="USD" default-value="5" error-message="Enter at least $10"></um-money-field>',
    `<um-money-field label="Disabled" locale="uk-UA" currencies="${currencies.join(' ')}" default-currency="UAH" default-value="1234.50" disabled></um-money-field>`,
  ),
} satisfies Scene
