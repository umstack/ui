import { RepeatableRows } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const fields = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email' as const },
]
const rows = [
  { name: 'Olena Koval', email: 'olena@edu.ua' },
  { name: 'Bohdan Shevchenko', email: 'bohdan@edu.ua' },
]

export default {
  react: () => (
    <Col>
      <RepeatableRows name="team" label="Team members" fields={fields} defaultValue={rows} minRows={1} maxRows={4} required />
    </Col>
  ),
  web: col(
    `<um-repeatable-rows name="team" label="Team members" fields='${JSON.stringify(fields)}' default-value='${JSON.stringify(rows)}' min-rows="1" max-rows="4" required></um-repeatable-rows>`,
  ),
} satisfies Scene
