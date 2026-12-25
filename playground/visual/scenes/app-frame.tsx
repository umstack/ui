import { AppFrame, NavLink, SidebarNav } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <div style={{ inlineSize: '36rem', blockSize: '16rem' }}>
        <AppFrame
          collapsible
          header={<strong>Course Portal</strong>}
          sidebar={
            <SidebarNav label="Sections">
              <NavLink href="#courses" active>Courses</NavLink>
              <NavLink href="#schedule">Schedule</NavLink>
            </SidebarNav>
          }
        >
          <p>Main course workspace content.</p>
        </AppFrame>
      </div>
      <div style={{ inlineSize: '36rem', blockSize: '16rem' }}>
        <AppFrame
          collapsible
          sidebarCollapsed
          header={<strong>Course Portal</strong>}
          sidebar={
            <SidebarNav label="Sections" collapsed>
              <NavLink href="#courses" active>Courses</NavLink>
              <NavLink href="#schedule">Schedule</NavLink>
            </SidebarNav>
          }
        >
          <p>Folded sidebar workspace content.</p>
        </AppFrame>
      </div>
    </Pair>
  ),
  web: pair(
    `<div style="inline-size:36rem;block-size:16rem">
      <um-app-frame collapsible>
        <div slot="header"><strong>Course Portal</strong></div>
        <div slot="sidebar">
          <um-sidebar-nav label="Sections">
            <um-nav-link href="#courses" active>Courses</um-nav-link>
            <um-nav-link href="#schedule">Schedule</um-nav-link>
          </um-sidebar-nav>
        </div>
        <p>Main course workspace content.</p>
      </um-app-frame>
    </div>`,
    `<div style="inline-size:36rem;block-size:16rem">
      <um-app-frame collapsible sidebar-collapsed>
        <div slot="header"><strong>Course Portal</strong></div>
        <div slot="sidebar">
          <um-sidebar-nav label="Sections" collapsed>
            <um-nav-link href="#courses" active>Courses</um-nav-link>
            <um-nav-link href="#schedule">Schedule</um-nav-link>
          </um-sidebar-nav>
        </div>
        <p>Folded sidebar workspace content.</p>
      </um-app-frame>
    </div>`,
  ),
} satisfies Scene
