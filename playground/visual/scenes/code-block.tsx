import { CodeBlock } from '@umstack/react'
import { col, Col, type Scene } from '../scene'

const code = [
  'import { highlightCode } from "@umstack/core"',
  'const lines = highlightCode("const ok = true", "ts")',
  'console.log(lines.length)',
].join('\n')
const codeAttr = code.replaceAll('\n', '&#10;').replaceAll('"', '&quot;')

export default {
  react: () => (
    <Col>
      <CodeBlock title="demo.ts" language="ts" code={code} markedLines="2" />
    </Col>
  ),
  web: col(
    `<um-code-block title="demo.ts" language="ts" marked-lines="2" code="${codeAttr}"></um-code-block>`,
  ),
} satisfies Scene
