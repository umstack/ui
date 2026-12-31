import { TabBar } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'overview', label: 'Overview', pinned: true },
  { value: 'syllabus', label: 'Syllabus', closable: true },
  { value: 'lectures', label: 'Lectures', closable: true, badge: '12' },
  { value: 'labs', label: 'Lab work', closable: true },
  { value: 'grades', label: 'Gradebook', closable: true },
  { value: 'students', label: 'Students', closable: true },
]

export default {
  react: () => (
    <div style={{ inlineSize: '26rem' }}>
      <TabBar label="Course tabs" items={items} defaultValue="overview" addable reorderable maxVisible={4} />
    </div>
  ),
  web: `<div style="inline-size:26rem"><um-tab-bar label="Course tabs" default-value="overview" addable reorderable max-visible="4" items='${JSON.stringify(items)}'></um-tab-bar></div>`,
} satisfies Scene
