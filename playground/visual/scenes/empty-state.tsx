import { Button, EmptyState } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <EmptyState title="No courses yet" description="Create a course to begin." icon="?" action={<Button color="primary">Create</Button>} />
      <EmptyState title="Nothing found" description="Try another search." size="compact" variant="unframed" />
    </Col>
  ),
  web: col(
    `<um-empty-state title="No courses yet" description="Create a course to begin.">
      <span slot="icon">?</span><um-button slot="action" color="primary">Create</um-button>
    </um-empty-state>`,
    '<um-empty-state title="Nothing found" description="Try another search." size="compact" variant="unframed"></um-empty-state>',
  ),
} satisfies Scene
