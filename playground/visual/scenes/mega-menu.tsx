import { MegaMenu } from '@umstack/react'
import type { Scene } from '../scene'

const items = [
  {
    value: 'academics',
    label: 'Academics',
    columns: [
      {
        heading: 'Faculties',
        links: [
          { label: 'Computer Science', href: '#cs', description: 'Algorithms and systems', badge: 'Popular' },
          { label: 'Mathematics', href: '#math', description: 'Modeling and optimization' },
        ],
      },
    ],
    featured: { title: 'Fall Admissions', description: 'Apply before August 20', href: '#admissions', cta: 'View schedule' },
  },
  { value: 'about', label: 'About', href: '#about' },
]

export default {
  react: () => (
    <div style={{ inlineSize: '40rem', minBlockSize: '18rem' }}>
      <MegaMenu label="University navigation" items={items} defaultOpenValue="academics" />
    </div>
  ),
  web: `<div style="inline-size:40rem;min-block-size:18rem"><um-mega-menu label="University navigation" default-open-value="academics" items='${JSON.stringify(items)}'></um-mega-menu></div>`,
} satisfies Scene
