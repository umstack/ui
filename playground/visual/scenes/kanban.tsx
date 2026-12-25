import { Kanban } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const columns = [
  { value: 'todo', label: 'To do', cards: [
    { value: 'outline', label: 'Write the outline', description: 'Olena, 12 September' },
    { value: 'exam', label: 'Exam date', disabled: true },
  ] },
  { value: 'review', label: 'Review', limit: 1, cards: [{ value: 'syllabus', label: 'Check the syllabus' }] },
  { value: 'done', label: 'Done', cards: [] },
]

export default {
  react: () => (
    <Pair>
      <Kanban label="Course preparation" columns={columns} />
      <Kanban label="Read-only board" readOnly columns={columns} />
    </Pair>
  ),
  web: pair(
    `<um-kanban style="display:block" label="Course preparation" columns='${JSON.stringify(columns)}'></um-kanban>`,
    `<um-kanban style="display:block" label="Read-only board" read-only columns='${JSON.stringify(columns)}'></um-kanban>`,
  ),
} satisfies Scene
