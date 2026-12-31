import { RichSelect } from '@umstack/react'
import { each, pair, Pair, sizes, type Scene } from '../scene'

const variants = ['flat', 'bordered', 'faded', 'underlined'] as const
const options = [
  { value: 'olena', label: 'Olena Kovalenko', description: 'Professor', badge: 'O', trailing: '3 courses' },
  { value: 'taras', label: 'Taras Melnyk', description: 'Lecturer', badge: 'T' },
]
const data = `options='${JSON.stringify(options)}'`

export default {
  react: () => (
    <Pair>
      {variants.map(variant => <RichSelect key={variant} label={variant} variant={variant} options={options} defaultSelectedKeys={['olena']} />)}
      {sizes.map(size => <RichSelect key={size} label={size} size={size} options={options} />)}
      <RichSelect label="Several" selectionMode="multiple" maxShown={1} clearable options={options} defaultSelectedKeys={['olena', 'taras']} />
      <RichSelect label="Invalid" errorMessage="Choose a teacher" options={options} />
      <RichSelect label="Disabled" disabled options={options} defaultSelectedKeys={['taras']} />
    </Pair>
  ),
  web: pair(
    each(variants, variant => `<um-rich-select label="${variant}" variant="${variant}" ${data} default-selected-keys='["olena"]'></um-rich-select>`),
    each(sizes, size => `<um-rich-select label="${size}" size="${size}" ${data}></um-rich-select>`),
    `<um-rich-select label="Several" selection-mode="multiple" max-shown="1" clearable ${data} default-selected-keys='["olena","taras"]'></um-rich-select>`,
    `<um-rich-select label="Invalid" error-message="Choose a teacher" ${data}></um-rich-select>`,
    `<um-rich-select label="Disabled" disabled ${data} default-selected-keys='["taras"]'></um-rich-select>`,
  ),
} satisfies Scene
