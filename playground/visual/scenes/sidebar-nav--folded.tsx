import { NavLink, SidebarNav, SidebarNavGroup } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <SidebarNav label="Course sections" collapsible defaultCollapsed>
      <SidebarNavGroup title="Workspace" defaultOpen>
        <NavLink href="#courses" active icon={<span>C</span>}>Courses</NavLink>
        <NavLink href="#schedule" icon={<span>S</span>}>Schedule</NavLink>
      </SidebarNavGroup>
    </SidebarNav>
  ),
  web: `
    <um-sidebar-nav label="Course sections" collapsible default-collapsed>
      <um-sidebar-nav-group title="Workspace" default-open>
        <um-nav-link href="#courses" active><span slot="icon">C</span>Courses</um-nav-link>
        <um-nav-link href="#schedule"><span slot="icon">S</span>Schedule</um-nav-link>
      </um-sidebar-nav-group>
    </um-sidebar-nav>`,
} satisfies Scene
