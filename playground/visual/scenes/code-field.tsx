import { CodeField } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const diagnostics = [
  { line: 3, column: 14, message: 'Expected value', severity: 'error' as const },
  { line: 2, column: 3, message: 'Check naming', severity: 'warning' as const },
]
const sample = '{\n  "course": "Algorithms",\n  "credits": ,\n  "open": true\n}'

export default {
  react: () => (
    <Pair>
      <CodeField
        label="Course JSON"
        language="json"
        rows={5}
        defaultValue={sample}
        diagnostics={diagnostics}
      />
      <CodeField label="Read-only" language="ts" rows={4} defaultValue="export const ok = true" readOnly />
    </Pair>
  ),
  web: pair(
    `<um-code-field label="Course JSON" language="json" rows="5" default-value='${sample}' diagnostics='${JSON.stringify(diagnostics)}'></um-code-field>`,
    '<um-code-field label="Read-only" language="ts" rows="4" default-value="export const ok = true" readonly></um-code-field>',
  ),
} satisfies Scene
