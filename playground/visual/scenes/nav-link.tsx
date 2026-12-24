import { NavLink } from '@umstack/react'
import { col, Col, each, sizes, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      {sizes.map(size => <NavLink key={size} href="#courses" size={size}>Courses {size}</NavLink>)}
      <NavLink href="#reports" active startContent="★" endContent="3">Active</NavLink>
      <NavLink href="#archive" disabled>Disabled</NavLink>
    </Col>
  ),
  web: col(
    each(sizes, size => `<um-nav-link href="#courses" size="${size}">Courses ${size}</um-nav-link>`),
    '<um-nav-link href="#reports" active><span slot="start">★</span>Active<span slot="end">3</span></um-nav-link>',
    '<um-nav-link href="#archive" disabled>Disabled</um-nav-link>',
  ),
} satisfies Scene
