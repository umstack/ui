import assert from 'node:assert/strict'
import { glob, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import typescriptParser from '@typescript-eslint/parser'
import { Linter } from 'eslint'
import { registry } from '../../cli/src/registry.ts'
import { readComponentExports } from '../../../scripts/component-exports.ts'
import plugin from '../dist/index.js'
import * as components from '../src/components.ts'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const linter = new Linter()
const config: Linter.Config[] = [
  { files: ['**/*.tsx'], languageOptions: { parser: typescriptParser, parserOptions: { ecmaFeatures: { jsx: true } } } },
  plugin.configs.recommended,
]

/** Returns one readable line per finding, including code that could not be parsed. */
function lint(name: string, code: string): string[] {
  return linter.verify(code, config, { filename: 'example.tsx' })
    .map(({ line, ruleId, message }) => `${name}:${line} ${ruleId} ${message}`)
}

async function read(pattern: string) {
  const files: { path: string; content: string }[] = []
  for await (const path of glob(pattern, { cwd: root })) files.push({ path, content: await readFile(`${root}${path}`, 'utf8') })
  assert.ok(files.length > 0, `Nothing matches ${pattern}`)
  return files
}

test('the playground has no findings', async () => {
  const files = await read('playground/src/**/*.tsx')
  assert.deepEqual(files.flatMap(({ path, content }) => lint(path, content)), [])
})

test('the generated component examples have no findings', async () => {
  const guides = await read('docs/components/*/AGENTS.md')
  const examples = guides.flatMap(({ path, content }) =>
    [...content.matchAll(/```tsx\n([\s\S]*?)```/g)].map(match => ({ path, code: match[1] ?? '' })))
  assert.ok(examples.some(({ code }) => code.includes('@umstack/react')))
  assert.deepEqual(examples.flatMap(({ path, code }) => lint(path, code)), [])
})

test('the CLI templates have no findings', () => {
  const files = registry.flatMap(entry => entry.files)
  assert.ok(files.length > 0)
  assert.deepEqual(files.flatMap(({ name, content }) => lint(name, content)), [])
})

test('every component a rule names is exported by the React, Remix and Solid adapters', async () => {
  const names = new Set(Object.values(components).flatMap(group => [...group.keys()]))
  for (const { component } of components.dialogHeadings.values()) names.add(component)
  for (const adapter of ['react', 'remix', 'solid']) {
    const exports = new Set((await readComponentExports(`${root}packages/${adapter}/src/index.ts`)).map(({ exportName }) => exportName))
    assert.deepEqual([...names].filter(name => !exports.has(name)), [], `missing from @umstack/${adapter}`)
  }
})
