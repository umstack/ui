import { BreadcrumbItem, Breadcrumbs } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <div style={{ minBlockSize: '10rem' }}>
      <Breadcrumbs maxItems={3}>
        <BreadcrumbItem href="#uni">University</BreadcrumbItem>
        <BreadcrumbItem href="#faculty">Faculty of Informatics</BreadcrumbItem>
        <BreadcrumbItem href="#cs">Computer Science</BreadcrumbItem>
        <BreadcrumbItem href="#algo">Algorithms</BreadcrumbItem>
        <BreadcrumbItem isCurrent>Week 4</BreadcrumbItem>
      </Breadcrumbs>
    </div>
  ),
  web: `
    <div style="min-block-size:10rem">
      <um-breadcrumbs max-items="3">
        <um-breadcrumb-item href="#uni">University</um-breadcrumb-item>
        <um-breadcrumb-item href="#faculty">Faculty of Informatics</um-breadcrumb-item>
        <um-breadcrumb-item href="#cs">Computer Science</um-breadcrumb-item>
        <um-breadcrumb-item href="#algo">Algorithms</um-breadcrumb-item>
        <um-breadcrumb-item current>Week 4</um-breadcrumb-item>
      </um-breadcrumbs>
    </div>`,
  steps: [{ click: '.breadcrumbs-ellipsis' }],
} satisfies Scene
