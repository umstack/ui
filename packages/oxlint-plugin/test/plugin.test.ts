import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import plugin from '../dist/index.js'
import { runOxlint } from './support.ts'

const packageFile = (path: string) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const ruleNames = Object.keys(plugin.rules).sort()

test('Oxlint loads the recommended config and reports every rule', async () => {
  const code = `import { useState } from 'react'
import { Button, Checkbox, Link, Modal, ModalBody } from '@umstack/remix'
export function Example(handle) {
  let danger = false
  const warn = () => { danger = true; handle.update() }
  return () => (
    <form action="/save">
      <Button setup={{ color: danger ? 'danger' : 'primary' }}>Save</Button>
      <Button setup={{ iconOnly: true }} mix={warn}><svg /></Button>
      <Checkbox isDisabled>Accept</Checkbox>
      <Link href="/a"><Button setup={{ type: 'button' }}>Open</Button></Link>
      <div style={{ color: '#ff0000' }}>Alert</div>
      <Checkbox />
      <Modal open={danger}><ModalBody>Text</ModalBody></Modal>
    </form>
  )
}`
  const diagnostics = await runOxlint([{ path: 'example.jsx', content: code }])
  assert.deepEqual(diagnostics.map(({ code }) => code).sort(), ruleNames.map(name => `@umstack(${name})`))
})

test('the recommended config turns on every rule, and only warns about old names and colors', async () => {
  const { rules } = JSON.parse(await packageFile('recommended.json')) as { rules: Record<string, string> }
  assert.deepEqual(rules, Object.fromEntries(ruleNames.map(name =>
    [`@umstack/${name}`, name === 'no-deprecated-props' || name === 'no-raw-colors' ? 'warn' : 'error'])))
})

test('the README has a section for every rule', async () => {
  const headings = [...(await packageFile('README.md')).matchAll(/^### `([^`]+)`$/gm)].map(match => match[1])
  assert.deepEqual(headings.sort(), ruleNames)
})
