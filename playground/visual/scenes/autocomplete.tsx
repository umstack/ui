import { Autocomplete } from '@umstack/react'
import { each, pair, Pair, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const items = [{ value: 'kyiv', label: 'Kyiv' }, { value: 'lviv', label: 'Lviv' }]
const json = JSON.stringify(items)

export default {
  own: ['web'],
  react: () => (
    <Pair>
      {variants.map(variant => <Autocomplete key={variant} variant={variant} label={variant} items={items} defaultValue="kyiv" clearable />)}
      <Autocomplete label="Outside" labelPlacement="outside" placeholder="Choose a city" items={items} description="Where you study" />
      <Autocomplete label="Invalid" items={items} errorMessage="Choose a city" required />
      <Autocomplete label="Disabled" items={items} defaultValue="lviv" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-autocomplete variant="${variant}" label="${variant}" items='${json}' value="kyiv" clearable></um-autocomplete>`),
    `<um-autocomplete label="Outside" label-placement="outside" placeholder="Choose a city" items='${json}' description="Where you study"></um-autocomplete>`,
    `<um-autocomplete label="Invalid" items='${json}' error-message="Choose a city" required></um-autocomplete>`,
    `<um-autocomplete label="Disabled" items='${json}' value="lviv" disabled></um-autocomplete>`,
  ),
} satisfies Scene
