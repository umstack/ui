import { Button, Dropdown, DropdownItem } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 320, height: 260 },
  steps: [{ click: '.btn' }],
  react: () => (
    <Dropdown trigger={<Button>Actions</Button>}>
      <DropdownItem active>View course</DropdownItem>
      <DropdownItem>Copy link</DropdownItem>
      <DropdownItem disabled>Archive</DropdownItem>
      <DropdownItem danger>Delete</DropdownItem>
    </Dropdown>
  ),
  web: `
    <um-dropdown>
      <um-button slot="trigger">Actions</um-button>
      <um-dropdown-item active>View course</um-dropdown-item>
      <um-dropdown-item>Copy link</um-dropdown-item>
      <um-dropdown-item disabled>Archive</um-dropdown-item>
      <um-dropdown-item danger>Delete</um-dropdown-item>
    </um-dropdown>`,
} satisfies Scene
