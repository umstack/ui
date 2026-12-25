import { CommandPalette } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  { value: 'new-course', label: 'New course', section: 'Create', shortcut: 'mod+shift+n', icon: 'M12 5v14M5 12h14' },
  { value: 'gradebook', label: 'Open gradebook', section: 'Go to' },
  { value: 'archive', label: 'Archive course', section: 'Manage', description: 'Only owners can archive', disabled: true },
]

export default {
  viewport: { width: 640, height: 480 },
  react: () => <CommandPalette defaultOpen label="Course commands" items={items} />,
  web: `<um-command-palette open label="Course commands" items='${JSON.stringify(items)}'></um-command-palette>`,
} satisfies Scene
