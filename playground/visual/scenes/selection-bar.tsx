import { SelectionBar } from '@umstack/react'
import type { Scene } from '../scene'

const actions = [
  { id: 'export', label: 'Export' },
  { id: 'delete', label: 'Delete', color: 'danger' as const },
]

export default {
  viewport: { width: 520, height: 140 },
  react: () => (
    <SelectionBar
      count={3}
      total={12}
      placement="inline"
      actions={actions}
      disableAnimation
    />
  ),
  web: `
    <um-selection-bar
      count="3"
      total="12"
      placement="inline"
      actions='${JSON.stringify(actions)}'
      disable-animation
    ></um-selection-bar>`,
} satisfies Scene
