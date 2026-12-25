import { Navbar, NavbarBrand, NavbarContent, NavbarItem } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <Navbar bordered position="static">
      <NavbarBrand><strong>Course portal</strong></NavbarBrand>
      <NavbarContent justify="end">
        <NavbarItem active><a href="#courses">Courses</a></NavbarItem>
        <NavbarItem><a href="#reports">Reports</a></NavbarItem>
      </NavbarContent>
    </Navbar>
  ),
  web: `
    <um-navbar bordered position="static">
      <um-navbar-brand><strong>Course portal</strong></um-navbar-brand>
      <um-navbar-content justify="end">
        <um-navbar-item active><a href="#courses">Courses</a></um-navbar-item>
        <um-navbar-item><a href="#reports">Reports</a></um-navbar-item>
      </um-navbar-content>
    </um-navbar>`,
  angular: async () => {
    const { UmNavbar, UmNavbarBrand, UmNavbarContent, UmNavbarItem } = await import('@umstack/angular')
    return {
      imports: [UmNavbar, UmNavbarBrand, UmNavbarContent, UmNavbarItem],
      template: `
        <um-navbar [bordered]="true" position="static">
          <um-navbar-brand><strong>Course portal</strong></um-navbar-brand>
          <um-navbar-content justify="end">
            <um-navbar-item [active]="true"><a href="#courses">Courses</a></um-navbar-item>
            <um-navbar-item><a href="#reports">Reports</a></um-navbar-item>
          </um-navbar-content>
        </um-navbar>`,
    }
  },
} satisfies Scene
