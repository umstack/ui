import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { evaluateErrorText, scanCoreErrorMessages } from '../check-error-messages.mjs'

test('all built-in core error messages are plain and actionable or explicitly listed in exceptions.json', () => {
  const result = scanCoreErrorMessages()
  assert.equal(result.ok, true, `Unexpected error text issues: ${JSON.stringify(result.findings, null, 2)}`)
  assert.ok(result.checked.length >= 10, `Expected at least 10 core error strings, got ${result.checked.length}`)
})

test('evaluateErrorText catches jargon, raw codes, bare dead-end labels, and long text', () => {
  assert.equal(evaluateErrorText('Enter a color such as #006fee.').ok, true)
  assert.equal(evaluateErrorText('Invalid selection.').ok, false)
  assert.equal(evaluateErrorText('ERR_BAD_INPUT: regex mismatch').ok, false)
  assert.equal(evaluateErrorText('Something went wrong.').ok, false)
  assert.equal(evaluateErrorText('x'.repeat(200)).ok, false)
})

test('scanCoreErrorMessages fails when a source file introduces a bare or jargon error message', () => {
  const dir = mkdtempSync(join(tmpdir(), 'umstack-error-check-'))
  try {
    mkdirSync(join(dir, 'packages/core/src'), { recursive: true })
    mkdirSync(join(dir, 'docs/accessibility'), { recursive: true })
    writeFileSync(join(dir, 'docs/accessibility/exceptions.json'), JSON.stringify({ errorMessages: [] }))
    writeFileSync(
      join(dir, 'packages/core/src/sample-field.ts'),
      'const defaultLabels = { invalid: "Invalid input.", required: "ERR_REQUIRED_FIELD: validation failed" }\n',
    )

    const result = scanCoreErrorMessages(dir)
    assert.equal(result.ok, false)
    assert.equal(result.findings.length, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
