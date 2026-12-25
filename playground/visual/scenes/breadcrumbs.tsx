import { BreadcrumbItem, Breadcrumbs } from '@umstack/react'
import { col, Col, each, sizes, type Scene } from '../scene'

const underlines = ['always', 'hover'] as const

export default {
  own: ['angular'],
  react: () => (
    <Col>
      {sizes.map(size => (
        <Breadcrumbs key={size} size={size}>
          <BreadcrumbItem href="#courses">Courses</BreadcrumbItem>
          <BreadcrumbItem href="#archive" disabled>Archive</BreadcrumbItem>
          <BreadcrumbItem isCurrent>Algebra</BreadcrumbItem>
        </Breadcrumbs>
      ))}
      {underlines.map(underline => (
        <Breadcrumbs key={underline} color="primary" underline={underline}>
          <BreadcrumbItem href="#courses">Courses</BreadcrumbItem>
          <BreadcrumbItem isCurrent>Algebra</BreadcrumbItem>
        </Breadcrumbs>
      ))}
    </Col>
  ),
  web: col(
    each(sizes, size => `
      <um-breadcrumbs size="${size}">
        <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>
        <um-breadcrumb-item href="#archive" disabled>Archive</um-breadcrumb-item>
        <um-breadcrumb-item current>Algebra</um-breadcrumb-item>
      </um-breadcrumbs>`),
    each(underlines, underline => `
      <um-breadcrumbs color="primary" underline="${underline}">
        <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>
        <um-breadcrumb-item current>Algebra</um-breadcrumb-item>
      </um-breadcrumbs>`),
  ),
  angular: async () => {
    const { UmBreadcrumbItem, UmBreadcrumbs } = await import('@umstack/angular')
    return {
      imports: [UmBreadcrumbs, UmBreadcrumbItem],
      template: col(
        each(sizes, size => `
          <um-breadcrumbs size="${size}">
            <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>
            <um-breadcrumb-item href="#archive" [disabled]="true">Archive</um-breadcrumb-item>
            <um-breadcrumb-item [isCurrent]="true">Algebra</um-breadcrumb-item>
          </um-breadcrumbs>`),
        each(underlines, underline => `
          <um-breadcrumbs color="primary" underline="${underline}">
            <um-breadcrumb-item href="#courses">Courses</um-breadcrumb-item>
            <um-breadcrumb-item [isCurrent]="true">Algebra</um-breadcrumb-item>
          </um-breadcrumbs>`),
      ),
    }
  },
} satisfies Scene
