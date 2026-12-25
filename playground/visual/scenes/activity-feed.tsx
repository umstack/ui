import { ActivityFeed } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const items = [
  { id: 'a1', type: 'edit', actor: 'Olena Kovalenko', target: 'Syllabus', summary: 'Olena updated Week 3 reading list', time: '11:20', color: 'primary' as const },
  { id: 'a2', type: 'edit', actor: 'Taras Melnyk', target: 'Syllabus', summary: 'Taras updated grading rubric', time: '11:18', color: 'primary' as const },
  { id: 'a3', type: 'publish', actor: 'Nataliia Tkachenko', target: 'Autumn 2026', summary: 'Nataliia published the Autumn 2026 timetable', time: '09:30', color: 'success' as const },
]

export default {
  react: () => (
    <Pair>
      <ActivityFeed label="Course workspace activity" items={items} filterable />
      <ActivityFeed label="Course workspace activity" items={items} defaultExpandedGroups={['grp:a1']} />
    </Pair>
  ),
  web: pair(
    `<um-activity-feed style="display:block" label="Course workspace activity" filterable items='${JSON.stringify(items)}'></um-activity-feed>`,
    `<um-activity-feed style="display:block" label="Course workspace activity" items='${JSON.stringify(items)}'></um-activity-feed>`,
  ),
} satisfies Scene
