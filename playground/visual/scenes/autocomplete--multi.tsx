import { MultiAutocomplete } from '@umstack/react'
import type { Scene } from '../scene'

const items = [{ value: 'kyiv', label: 'Kyiv' }, { value: 'lviv', label: 'Lviv' }, { value: 'odesa', label: 'Odesa' }]

export default {
  viewport: { width: 400, height: 320 },
  // Past the two selected tags to the field. Not a click; see autocomplete--open.
  steps: [{ press: 'Tab' }, { press: 'Tab' }, { press: 'Tab' }],
  own: ['web'],
  react: () => <MultiAutocomplete label="Destinations" items={items} defaultValue={['kyiv', 'lviv']} clearable />,
  web: `<um-multi-autocomplete label="Destinations" items='${JSON.stringify(items)}' default-value='["kyiv","lviv"]' clearable></um-multi-autocomplete>`,
} satisfies Scene
