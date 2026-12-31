import { Menubar, type MenubarItem } from '@umstack/react'
import type { Scene } from '../scene'

const items: MenubarItem[] = [
  { key: 'file', label: 'File', items: [
    { key: 'new', label: 'New', shortcut: 'Ctrl+N' },
    { key: 'export', label: 'Export', items: [{ key: 'pdf', label: 'PDF' }] },
    { key: 'print', label: 'Print', separator: true },
  ] },
  { key: 'view', label: 'View', items: [{ key: 'outline', label: 'Outline', checked: true }] },
  { key: 'tools', label: 'Tools', disabled: true, items: [{ key: 'spelling', label: 'Spelling' }] },
]

export default {
  viewport: { width: 420, height: 260 },
  steps: [{ press: 'Tab' }, { press: 'ArrowDown' }],
  react: () => <Menubar label="Document" items={items} />,
  web: `<um-menubar label="Document" items='${JSON.stringify(items)}'></um-menubar>`,
} satisfies Scene
