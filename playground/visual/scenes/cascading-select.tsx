import { CascadingSelect } from '@umstack/react'
import { Col, col, type Scene } from '../scene'

const levels = [
  {
    id: 'faculty',
    label: 'Faculty',
    options: [
      { value: 'science', label: 'Science', children: [{ value: 'math', label: 'Mathematics', children: [{ value: 'ma-11', label: 'MA-11' }] }] },
    ],
  },
  { id: 'department', label: 'Department' },
  { id: 'group', label: 'Group' },
]

export default {
  react: () => (
    <Col>
      <CascadingSelect label="Academic unit" levels={levels} defaultValue={['science', 'math', 'ma-11']} required />
    </Col>
  ),
  web: col(
    `<um-cascading-select label="Academic unit" levels='${JSON.stringify(levels)}' default-value='["science","math","ma-11"]' required></um-cascading-select>`,
  ),
} satisfies Scene
