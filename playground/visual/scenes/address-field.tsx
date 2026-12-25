import { AddressField } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const sample = { region: 'Київська', city: 'Київ', street: 'Хрещатик', building: '22', postcode: '01001' }

export default {
  react: () => (
    <Col>
      <AddressField name="address" label="Postal address" defaultValue={sample} required />
    </Col>
  ),
  web: col(
    `<um-address-field name="address" label="Postal address" default-value='${JSON.stringify(sample)}' required></um-address-field>`,
  ),
} satisfies Scene
