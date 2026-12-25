import { CopyButton } from '@umstack/react'
import { row, Row, type Scene } from '../scene'

export default {
  react: () => (
    <Row>
      <CopyButton text="link" label="Copy link" />
      <CopyButton text="link" label="Copy link" color="primary" variant="solid" size="lg" />
      <CopyButton text="link" label="Copy link" iconOnly />
      <CopyButton text="link" label="Copy link" disabled />
    </Row>
  ),
  web: row(
    '<um-copy-button text="link" label="Copy link"></um-copy-button>',
    '<um-copy-button text="link" label="Copy link" color="primary" variant="solid" size="lg"></um-copy-button>',
    '<um-copy-button text="link" label="Copy link" icon-only></um-copy-button>',
    '<um-copy-button text="link" label="Copy link" disabled></um-copy-button>',
  ),
} satisfies Scene
