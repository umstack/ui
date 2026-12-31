import { TextEditor } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const sample = '<p>Welcome to <strong>Web Engineering</strong>!</p><ul><li>First lecture Tuesday</li><li>See <a href="https://umstack.dev" rel="noopener noreferrer">syllabus</a></li></ul>'

export default {
  react: () => (
    <Pair>
      <TextEditor label="Course announcement" description="Bold, lists, and safe links." defaultValue={sample} required />
      <TextEditor label="Flat variant" variant="flat" placeholder="Write a note..." />
      <TextEditor label="Invalid state" defaultValue="" errorMessage="Enter an announcement." />
      <TextEditor label="Read-only" defaultValue={sample} readOnly />
    </Pair>
  ),
  web: pair(
    `<um-text-editor label="Course announcement" description="Bold, lists, and safe links." default-value='${sample}' required></um-text-editor>`,
    '<um-text-editor label="Flat variant" variant="flat" placeholder="Write a note..."></um-text-editor>',
    '<um-text-editor label="Invalid state" error-message="Enter an announcement."></um-text-editor>',
    `<um-text-editor label="Read-only" default-value='${sample}' readonly></um-text-editor>`,
  ),
} satisfies Scene
