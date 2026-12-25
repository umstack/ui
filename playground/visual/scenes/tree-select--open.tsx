import { TreeSelect } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'science', label: 'Science', children: [
    { value: 'physics', label: 'Physics', description: 'Two groups' },
    { value: 'chemistry', label: 'Chemistry' },
  ] },
  { value: 'arts', label: 'Arts', children: [{ value: 'history', label: 'History' }] },
  { value: 'archive', label: 'Archive', disabled: true },
]

export default {
  viewport: { width: 360, height: 360 },
  steps: [{ press: 'Tab' }, { press: 'Enter' }],
  react: () => (
    <TreeSelect label="Departments" selectionMode="multiple" searchable items={items} defaultExpandedKeys={['science']} defaultSelectedKeys={['physics', 'arts']} />
  ),
  web: `<um-tree-select label="Departments" selection-mode="multiple" searchable default-expanded-keys='["science"]' default-selected-keys='["physics","arts"]' items='${JSON.stringify(items)}'></um-tree-select>`,
} satisfies Scene
