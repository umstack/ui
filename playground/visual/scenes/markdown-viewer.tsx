import { MarkdownViewer } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const content = [
  '# Course notes',
  '',
  'Safe **Markdown** with `inline code` and [link](https://umstack.dev).',
  '',
  '- [x] Safe parser',
  '- [ ] Raw HTML blocked: <script>alert(1)</script>',
].join('\n')
const contentAttr = content.replaceAll('\n', '&#10;')

export default {
  react: () => (
    <Col>
      <MarkdownViewer label="Course notes" content={content} headingOffset={1} />
    </Col>
  ),
  web: col(
    `<um-markdown-viewer label="Course notes" heading-offset="1" content="${contentAttr}"></um-markdown-viewer>`,
  ),
} satisfies Scene
