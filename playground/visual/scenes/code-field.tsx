import { CodeField } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const sample = '{\n  "course": "Algorithms",\n  "credits": ,\n  "open": true\n}'

export default {
  react: () => (
    <Pair>
      <CodeField
        label="Course JSON"
        language="json"
        rows={5}
        defaultValue={sample}
        diagnostics={[
          { line: 3, column: 14, message: 'Expected value', severity: 'error' },
          { line: 2, column: 3, message: 'Check naming', severity: 'warning' },
        ]}
      />
      <CodeField label="Read-only" language="ts" rows={4} defaultValue={'export const ok = true\n'} readOnly />
    </Pair>
  ),
  web: pair(
    `<um-code-field label="Course JSON" language="json" rows="5" default-value='${sample}'></um-code-field>`,
    '<um-code-field label="Read-only" language="ts" rows="4" default-value="export const ok = true" readonly></um-code-field>',
  ),
} satisfies Scene
