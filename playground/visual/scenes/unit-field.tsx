import { UnitField } from '@umstack/react'
import { Pair, pair, type Scene } from '../scene'

const units = [
  { value: 'kg', symbol: 'kg', label: 'kilograms' },
  { value: 'l', symbol: 'L', label: 'litres' },
]

export default {
  react: () => (
    <Pair>
      <UnitField name="area" label="Room area" unit="m2" unitSymbol="m²" unitLabel="square metres" defaultValue="48" required />
      <UnitField name="qty" unitName="unit" label="Package weight" variant="bordered" units={units} defaultValue="12.5" defaultUnit="kg" />
      <UnitField name="locked" label="Disabled" variant="bordered" unit="kg" unitSymbol="kg" defaultValue="5" disabled />
    </Pair>
  ),
  web: pair(
    '<um-unit-field name="area" label="Room area" unit="m2" unit-symbol="m²" unit-label="square metres" default-value="48" required></um-unit-field>',
    `<um-unit-field name="qty" unit-name="unit" label="Package weight" variant="bordered" units='${JSON.stringify(units)}' default-value="12.5" default-unit="kg"></um-unit-field>`,
    '<um-unit-field name="locked" label="Disabled" variant="bordered" unit="kg" unit-symbol="kg" default-value="5" disabled></um-unit-field>',
  ),
} satisfies Scene
