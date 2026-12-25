import { NavLink, SidebarNav, SidebarNavGroup } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <SidebarNav label="Course sections">
      <SidebarNavGroup title="Settings" defaultOpen>
        <NavLink href="#roles" active>Roles</NavLink>
        <NavLink href="#billing">Billing</NavLink>
      </SidebarNavGroup>
      <SidebarNavGroup title="Archive"><NavLink href="#old">Old</NavLink></SidebarNavGroup>
    </SidebarNav>
  ),
  web: `
    <um-sidebar-nav label="Course sections">
      <um-sidebar-nav-group title="Settings" default-open>
        <um-nav-link href="#roles" active>Roles</um-nav-link>
        <um-nav-link href="#billing">Billing</um-nav-link>
      </um-sidebar-nav-group>
      <um-sidebar-nav-group title="Archive"><um-nav-link href="#old">Old</um-nav-link></um-sidebar-nav-group>
    </um-sidebar-nav>`,
} satisfies Scene
