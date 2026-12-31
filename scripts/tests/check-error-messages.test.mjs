import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { extractErrorMessagesFromSource, scanErrorMessages } from '../check-error-messages.mjs'

/** Runs the scan on a small tree. `files` maps paths to source text. */
function scan(files, errorMessages = []) {
  const dir = mkdtempSync(join(tmpdir(), 'umstack-error-check-'))
  try {
    for (const [path, source] of Object.entries({ 'docs/accessibility/exceptions.json': JSON.stringify({ errorMessages }), ...files })) {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), source)
    }
    return scanErrorMessages(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('every built-in error text in core, the adapters and the examples says how to fix the problem', () => {
  const { ok, checked, findings, unusedExceptions } = scanErrorMessages()
  assert.deepEqual({ findings, unusedExceptions }, { findings: [], unusedExceptions: [] })
  assert.equal(ok, true)
  // Core and its language packs hold the error texts of every adapter. A moved folder would otherwise pass with nothing checked.
  for (const place of ['packages/core/src/', 'packages/core/src/locales/en.ts', 'packages/core/src/locales/uk.ts']) {
    assert.ok(checked.some(message => message.file.startsWith(place)), `No error text was found in ${place}`)
  }
  assert.ok(checked.some(message => message.file.startsWith('playground/') && /[а-яіїєґ]/i.test(message.text)), 'No Ukrainian text was found')
})

test('a text that only names the problem fails in core, an adapter template and a Ukrainian example', () => {
  const { ok, findings } = scan({
    'packages/core/src/sample.ts': `const labels = { invalid: 'This value is not valid.' }`,
    'packages/vue/src/Sample.vue': `<script setup>const { errorLabel = 'Text not copied' } = defineProps()</script>`,
    'playground/src/sample-previews.ts': `const text = { errorMessage: 'Не вдалося зберегти зміни.' }`,
    'packages/react/src/sample.tsx': `const labels = { invalid: 'This value is not valid. Enter a number.' }`,
  })
  assert.equal(ok, false)
  assert.deepEqual(findings.map(item => item.file).sort(), [
    'packages/core/src/sample.ts', 'packages/vue/src/Sample.vue', 'playground/src/sample-previews.ts',
  ])
})

test('an exception covers one exact text and fails when nothing needs it', () => {
  const files = { 'packages/core/src/sample.ts': `const labels = { invalid: 'This value is not valid.' }` }
  const exception = { target: 'packages/core/src/sample.ts:This value is not valid.', reason: 'Sample' }
  assert.equal(scan(files, [exception]).ok, true)
  const changed = scan({ 'packages/core/src/sample.ts': `const labels = { invalid: 'That value is not valid.' }` }, [exception])
  assert.equal(changed.findings.length, 1)
  assert.deepEqual(changed.unusedExceptions, [exception.target])
})

test('messages for developers and comments are not read as error texts', () => {
  const source = `
    // The value cannot be parsed.
    throw new Error('Options cannot be empty.')
    console.warn('The renderer failed twice.')
  `
  assert.deepEqual(extractErrorMessagesFromSource('packages/core/src/sample.ts', source), [])
})
