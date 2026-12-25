import { UkrainianNameField } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const sample = { surname: 'Шевченко', firstName: 'Тарас', patronymic: 'Григорович' }

export default {
  react: () => (
    <Col>
      <UkrainianNameField name="student" label="Student full name" defaultValue={sample} required />
    </Col>
  ),
  web: col(
    `<um-ukrainian-name-field name="student" label="Student full name" default-value='${JSON.stringify(sample)}' required></um-ukrainian-name-field>`,
  ),
} satisfies Scene
