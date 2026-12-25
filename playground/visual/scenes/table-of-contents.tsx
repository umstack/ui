import { TableOfContents } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { id: 'overview', label: 'Overview', level: 2 },
  { id: 'structure', label: 'Course structure', level: 2 },
  { id: 'modules', label: 'Weekly modules', level: 3 },
  { id: 'grading', label: 'Grading policy', level: 2 },
]

export default {
  react: () => (
    <div style={{ inlineSize: '16rem' }}>
      <TableOfContents title="On this page" items={items} activeId="modules" />
    </div>
  ),
  web: `<div style="inline-size:16rem"><um-table-of-contents title="On this page" active-id="modules" items='${JSON.stringify(items)}'></um-table-of-contents></div>`,
} satisfies Scene
