import { Select } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const options = [{ value: 'kyiv', label: 'Kyiv' }, { value: 'lviv', label: 'Lviv' }]
const json = JSON.stringify(options)

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <Select key={variant} variant={variant} label={variant} options={options} defaultValue="kyiv" />)}
      {sizes.map(size => <Select key={size} size={size} label={size} options={options} defaultValue="kyiv" clearable />)}
      <Select label="Outside" labelPlacement="outside" placeholder="Choose a campus" options={options} description="Where you study" />
      <Select label="Invalid" options={options} errorMessage="Choose a campus" />
      <Select label="Disabled" options={options} defaultValue="lviv" disabled />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-select variant="${variant}" label="${variant}" options='${json}' value="kyiv"></um-select>`),
    each(sizes, size => `<um-select size="${size}" label="${size}" options='${json}' value="kyiv" clearable></um-select>`),
    `<um-select label="Outside" label-placement="outside" placeholder="Choose a campus" options='${json}' description="Where you study"></um-select>`,
    `<um-select label="Invalid" options='${json}' error-message="Choose a campus"></um-select>`,
    `<um-select label="Disabled" options='${json}' value="lviv" disabled></um-select>`,
  ),
} satisfies Scene
