import { SwipeActions } from '@umstack/react'
import type { Scene } from '../scene'

const leading = [{ id: 'pin', label: 'Pin', color: 'primary' as const }]
const trailing = [
  { id: 'archive', label: 'Archive', color: 'warning' as const },
  { id: 'delete', label: 'Delete', destructive: true },
]

export default {
  viewport: { width: 460, height: 140 },
  react: () => (
    <SwipeActions leadingActions={leading} trailingActions={trailing} disableAnimation>
      <div style={{ padding: '0.75rem' }}>Algebra homework #4</div>
    </SwipeActions>
  ),
  web: `
    <um-swipe-actions
      leading-actions='${JSON.stringify(leading)}'
      trailing-actions='${JSON.stringify(trailing)}'
      disable-animation
    >
      <div style="padding:0.75rem">Algebra homework #4</div>
    </um-swipe-actions>`,
} satisfies Scene
