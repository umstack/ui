import assert from 'node:assert/strict'
import { glob, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { registry } from '../../cli/src/registry.ts'
import { readComponentExports } from '../../../scripts/component-exports.ts'
import * as components from '../src/components.ts'
import { runOxlint } from './support.ts'

const root = fileURLToPath(new URL('../../../', import.meta.url))

/** Fails on any finding, including code that could not be parsed. */
async function assertClean(files: { path: string; content: string }[]) {
  assert.ok(files.length > 0)
  const findings = (await runOxlint(files)).map(({ filename, labels, code, message }) =>
    `${filename}:${labels[0]?.span.line} ${code} ${message}`)
  assert.deepEqual(findings, [])
}

async function read(pattern: string) {
  const files: { path: string; content: string }[] = []
  for await (const path of glob(pattern, { cwd: root })) files.push({ path, content: await readFile(`${root}${path}`, 'utf8') })
  return files
}

test('the playground has no findings', async () => {
  await assertClean(await read('playground/src/**/*.tsx'))
})

test('the generated component examples have no findings', async () => {
  const guides = await read('docs/components/*/AGENTS.md')
  const examples = guides.flatMap(({ path, content }) =>
    [...content.matchAll(/```tsx\n([\s\S]*?)```/g)].map((match, index) => ({ path: `${path}.${index}.tsx`, content: match[1] ?? '' })))
  assert.ok(examples.some(({ content }) => content.includes('@umstack/react')))
  await assertClean(examples)
})

test('the CLI templates have no findings', async () => {
  await assertClean(registry.flatMap(entry => entry.files.map(({ framework, name, content }) => ({ path: `${framework}/${name}`, content }))))
})

test('every component a rule names is exported by the React, Remix and Solid adapters', async () => {
  const names = new Set(Object.values(components).flatMap(group => [...group.keys()]))
  for (const { component } of components.dialogHeadings.values()) names.add(component)
  for (const adapter of ['react', 'remix', 'solid']) {
    const exports = new Set((await readComponentExports(`${root}packages/${adapter}/src/index.ts`)).map(({ exportName }) => exportName))
    assert.deepEqual([...names].filter(name => !exports.has(name)), [], `missing from @umstack/${adapter}`)
  }
})
