import { ShortcutSheet } from '@umstack/react'
import type { Scene } from '../scene'

const groups = [
  {
    title: 'Navigation',
    items: [
      { keys: 'mod+k', label: 'Open command palette' },
      { keys: '?', label: 'Keyboard shortcuts' },
    ],
  },
  {
    title: 'Editing',
    items: [
      { keys: 'mod+s', label: 'Save draft' },
      { keys: 'escape', label: 'Close active overlay' },
    ],
  },
]

export default {
  viewport: { width: 560, height: 380 },
  react: () => <ShortcutSheet groups={groups} defaultOpen searchable disableAnimation />,
  web: `<um-shortcut-sheet open searchable groups='${JSON.stringify(groups)}' disable-animation></um-shortcut-sheet>`,
} satisfies Scene
