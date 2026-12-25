import { Button, EmptyState } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <div data-density="compact" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <Button color="primary">Compact</Button>
        <Button variant="bordered">Secondary</Button>
      </div>
      <div data-density="comfortable" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <Button color="primary">Comfortable</Button>
        <Button variant="bordered">Secondary</Button>
      </div>
      <div data-text-size="xl">
        <Button color="primary">Extra-large text size</Button>
      </div>
      <EmptyState illustration="no-results" size="compact" title="No results" description="Try another keyword." />
    </Col>
  ),
  web: col(
    '<div data-density="compact" style="display:flex;gap:8px;align-items:center"><um-button color="primary">Compact</um-button><um-button variant="bordered">Secondary</um-button></div>',
    '<div data-density="comfortable" style="display:flex;gap:8px;align-items:center"><um-button color="primary">Comfortable</um-button><um-button variant="bordered">Secondary</um-button></div>',
    '<div data-text-size="xl"><um-button color="primary">Extra-large text size</um-button></div>',
    '<um-empty-state illustration="no-results" size="compact" title="No results" description="Try another keyword."></um-empty-state>',
  ),
} satisfies Scene
