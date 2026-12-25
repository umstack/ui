import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 560, height: 320 },
  react: () => (
    <Drawer defaultOpen placement="right" size="sm">
      <DrawerHeader>Course information</DrawerHeader>
      <DrawerBody>Two sections are available this term.</DrawerBody>
      <DrawerFooter><Button color="primary">Enrol</Button></DrawerFooter>
    </Drawer>
  ),
  web: `
    <um-drawer open placement="right" size="sm">
      <um-drawer-header>Course information</um-drawer-header>
      <um-drawer-body>Two sections are available this term.</um-drawer-body>
      <um-drawer-footer><um-button color="primary">Enrol</um-button></um-drawer-footer>
    </um-drawer>`,
} satisfies Scene
