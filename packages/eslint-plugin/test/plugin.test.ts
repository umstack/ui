import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { Linter } from 'eslint'
import plugin from '../dist/index.js'

const packageFile = (path: string) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

test('the recommended config runs with ESLint\'s own parser and every rule enabled', () => {
  const code = `import { useState } from 'react'
import { Button, Checkbox, Modal, ModalBody } from '@umstack/remix'
export function Example(handle) {
  let danger = false
  const warn = () => { danger = true; handle.update() }
  return () => (
    <form action="/save">
      <Button setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button>
      <Button setup={{ iconOnly: true }} mix={warn}><svg /></Button>
      <Checkbox />
      <Modal open={danger}><ModalBody>Text</ModalBody></Modal>
    </form>
  )
}`
  const messages = new Linter().verify(code, [
    plugin.configs.recommended,
    { languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } } },
  ])
  assert.deepEqual(
    messages.map(({ ruleId }) => ruleId).sort(),
    Object.keys(plugin.rules).map(name => `@umstack/${name}`).sort(),
  )
})

test('the built plugin reports the package name and version', async () => {
  const { name, version } = JSON.parse(await packageFile('package.json'))
  assert.equal(plugin.meta?.name, name)
  assert.equal(plugin.meta?.version, version)
})

test('the README has a section for every rule', async () => {
  const headings = [...(await packageFile('README.md')).matchAll(/^### `([^`]+)`$/gm)].map(match => match[1])
  assert.deepEqual(headings.sort(), Object.keys(plugin.rules).sort())
})
