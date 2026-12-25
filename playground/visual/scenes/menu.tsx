import { Menu, MenuDivider, MenuItem, MenuSection } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <Menu label="File" selectionMode="single" defaultSelectedKeys={['view']} disabledKeys={['archive']}>
      <MenuSection title="Manage file">
        <MenuItem value="view">View file</MenuItem>
        <MenuItem value="archive">Archive file</MenuItem>
        <MenuDivider />
        <MenuItem value="delete" danger>Delete file</MenuItem>
      </MenuSection>
    </Menu>
  ),
  web: `
    <um-menu label="File" selection-mode="single" default-selected-keys='["view"]' disabled-keys='["archive"]'>
      <um-menu-section title="Manage file">
        <um-menu-item value="view">View file</um-menu-item>
        <um-menu-item value="archive">Archive file</um-menu-item>
        <um-menu-divider></um-menu-divider>
        <um-menu-item value="delete" danger>Delete file</um-menu-item>
      </um-menu-section>
    </um-menu>`,
  angular: async () => {
    const { UmMenu, UmMenuDivider, UmMenuItem, UmMenuSection } = await import('@umstack/angular')
    return {
      imports: [UmMenu, UmMenuDivider, UmMenuItem, UmMenuSection],
      template: `
        <um-menu label="File" selectionMode="single" [defaultSelectedKeys]="['view']" [disabledKeys]="['archive']">
          <um-menu-section title="Manage file">
            <um-menu-item value="view">View file</um-menu-item>
            <um-menu-item value="archive">Archive file</um-menu-item>
            <um-menu-divider></um-menu-divider>
            <um-menu-item value="delete" [danger]="true">Delete file</um-menu-item>
          </um-menu-section>
        </um-menu>`,
    }
  },
} satisfies Scene
