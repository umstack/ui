import { Autocomplete } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'kyiv', label: 'Kyiv' },
  { value: 'lviv', label: 'Lviv' },
  { value: 'odesa', label: 'Odesa', disabled: true },
]

export default {
  viewport: { width: 360, height: 280 },
  // Not a click: the list opens on focus, and releasing the mouse button can close it again.
  steps: [{ press: 'Tab' }, { press: 'ArrowDown' }],
  own: ['web'],
  react: () => <Autocomplete label="Home city" items={items} />,
  web: `<um-autocomplete label="Home city" items='${JSON.stringify(items)}'></um-autocomplete>`,
} satisfies Scene
