import { Navbar, NavbarBrand, NavbarContent, NavbarMenu, NavbarMenuToggle } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  viewport: { width: 375, height: 240 },
  react: () => (
    <Navbar bordered position="static">
      <NavbarBrand><strong>Course portal</strong></NavbarBrand>
      <NavbarContent justify="end"><NavbarMenuToggle isOpen /></NavbarContent>
      <NavbarMenu isOpen><a href="#courses" role="menuitem">Courses</a><a href="#reports" role="menuitem">Reports</a></NavbarMenu>
    </Navbar>
  ),
  web: `
    <um-navbar bordered position="static">
      <um-navbar-brand><strong>Course portal</strong></um-navbar-brand>
      <um-navbar-content justify="end"><um-navbar-menu-toggle is-open></um-navbar-menu-toggle></um-navbar-content>
      <um-navbar-menu is-open><a href="#courses" role="menuitem">Courses</a><a href="#reports" role="menuitem">Reports</a></um-navbar-menu>
    </um-navbar>`,
} satisfies Scene
