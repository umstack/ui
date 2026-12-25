import { TreeView } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const items = [
  { value: 'lessons', label: 'Lessons', children: [
    { value: 'intro', label: 'Introduction', description: 'Edited yesterday' },
    { value: 'algebra', label: 'Algebra', children: [{ value: 'groups', label: 'Groups' }] },
  ] },
  { value: 'exams', label: 'Exams', children: [{ value: 'june', label: 'June' }] },
  { value: 'archive', label: 'Archive', disabled: true },
]

export default {
  react: () => (
    <Pair>
      <TreeView label="Course files" selectionMode="single" defaultExpandedKeys={['lessons']} defaultSelectedKeys={['intro']} items={items} />
      <TreeView label="No files" items={[]} emptyContent="Nothing here yet" />
    </Pair>
  ),
  web: pair(
    `<um-tree-view label="Course files" selection-mode="single" default-expanded-keys='["lessons"]' default-selected-keys='["intro"]' items='${JSON.stringify(items)}'></um-tree-view>`,
    '<um-tree-view label="No files" items="[]" empty-content="Nothing here yet"></um-tree-view>',
  ),
} satisfies Scene
