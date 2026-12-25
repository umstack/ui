import { Button, PageHeader } from '@umstack/react'
import type { Scene } from '../scene'

const breadcrumbs = [
  { label: 'Courses', href: '#courses' },
  { label: 'Algorithms', current: true },
]

const tabs = [
  { value: 'overview', label: 'Overview', href: '#overview' },
  { value: 'modules', label: 'Modules', href: '#modules', badge: '8' },
  { value: 'students', label: 'Students', href: '#students' },
]

export default {
  react: () => (
    <div style={{ inlineSize: '42rem' }}>
      <PageHeader
        title="Algorithms & Data Structures"
        subtitle="Fall 2026 syllabus, modules, and student progress."
        breadcrumbs={breadcrumbs}
        actions={<Button size="sm" color="primary">Publish</Button>}
        tabs={tabs}
        defaultActiveTab="overview"
      />
    </div>
  ),
  web: `<div style="inline-size:42rem">
    <um-page-header title="Algorithms & Data Structures" subtitle="Fall 2026 syllabus, modules, and student progress." default-active-tab="overview" breadcrumbs='${JSON.stringify(breadcrumbs)}' tabs='${JSON.stringify(tabs)}'>
      <um-button slot="actions" size="sm" color="primary">Publish</um-button>
    </um-page-header>
  </div>`,
} satisfies Scene
