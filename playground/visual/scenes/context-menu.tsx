import { ContextMenu, type ContextMenuItem } from '@umstack/react'
import type { Scene } from '../scene'

const items: ContextMenuItem[] = [
  { key: 'open', label: 'Open', icon: '📄' },
  { key: 'copy', label: 'Copy link', shortcut: 'Ctrl+C' },
  { key: 'move', label: 'Move to', items: [{ key: 'archive', label: 'Archive' }] },
  { key: 'pin', label: 'Keep at the top', checked: true, separator: true },
  { key: 'rename', label: 'Rename', disabled: true },
  { key: 'delete', label: 'Delete', danger: true, separator: true },
]

export default {
  viewport: { width: 420, height: 380 },
  steps: [{ press: 'Tab' }, { press: 'Shift+F10' }],
  react: () => <ContextMenu label="Actions" items={items}><button type="button">Syllabus.pdf</button></ContextMenu>,
  web: `<um-context-menu label="Actions" items='${JSON.stringify(items)}'><button type="button">Syllabus.pdf</button></um-context-menu>`,
} satisfies Scene
