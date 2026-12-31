import { ChoiceCards } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const options = [
  { value: 'online', title: 'Online', description: 'Live stream and recordings.', badge: 'Popular' },
  { value: 'campus', title: 'On campus', description: 'In-person seminars and labs.' },
  { value: 'archive', title: 'Archive', description: 'Closed for enrollment.', disabled: true },
]

export default {
  react: () => (
    <Col>
      <ChoiceCards name="format" label="Course format" options={options} defaultValue={['online']} required />
      <ChoiceCards name="extras" label="Multiple choice" selectionMode="multiple" options={options} defaultValue={['online', 'campus']} />
    </Col>
  ),
  web: col(
    `<um-choice-cards name="format" label="Course format" options='${JSON.stringify(options)}' default-value='["online"]' required></um-choice-cards>`,
    `<um-choice-cards name="extras" label="Multiple choice" selection-mode="multiple" options='${JSON.stringify(options)}' default-value='["online","campus"]'></um-choice-cards>`,
  ),
} satisfies Scene
