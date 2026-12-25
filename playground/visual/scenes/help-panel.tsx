import { HelpPanel } from '@umstack/react'
import type { Scene } from '../scene'

const contexts = [
  {
    id: 'courses',
    match: '/courses/*',
    title: 'Course management help',
    summary: 'Publishing modules, grading, and student access.',
    articles: [
      { id: 'enroll', title: 'Inviting students', body: 'Share the course invite link from the Students tab.', defaultOpen: true },
    ],
    links: [{ label: 'Course setup checklist', href: '#course-setup' }],
    shortcuts: [{ keys: 'g c', label: 'Go to courses' }],
  },
]

export default {
  react: () => (
    <div style={{ inlineSize: '24rem' }}>
      <HelpPanel contexts={contexts} pageKey="/courses/algorithms" defaultOpen />
    </div>
  ),
  web: `<div style="inline-size:24rem"><um-help-panel page-key="/courses/algorithms" default-open="true" contexts='${JSON.stringify(contexts)}'></um-help-panel></div>`,
} satisfies Scene
