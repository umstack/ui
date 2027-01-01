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

/** Examples of the adapters that do not use JSX, each in the kind of file that an application has. */
const templateExamples = [['vue', 'vue'], ['svelte', 'svelte'], ['ts', 'ts']] as const

test('the Vue, Svelte and Angular examples have no findings', async () => {
  const guides = await read('docs/components/*/AGENTS.md')
  await assertClean(templateExamples.flatMap(([language, extension]) => {
    const examples = guides.flatMap(({ path, content }) =>
      [...content.matchAll(new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``, 'g'))].map((match, index) => ({ path: `${path}.${index}.${extension}`, content: match[1] ?? '' })))
    assert.ok(examples.length > 200, `no examples in ${language}`)
    return examples
  }))
})

test('the HTML examples have no findings', async () => {
  const guides = await read('docs/components/*/AGENTS.md')
  // Oxlint does not open HTML files, so each example becomes the template of a Vue component.
  await assertClean(guides.flatMap(({ path, content }) =>
    [...content.matchAll(/```html\n([\s\S]*?)```/g)].map((match, index) => ({
      path: `${path}.${index}.vue`,
      content: `<script setup>\nimport '@umstack/web'\n</script>\n<template>\n${(match[1] ?? '').replace(/<script[\s\S]*?<\/script>/g, '')}\n</template>`,
    }))))
})

test('the Vue and Svelte files and the Angular examples of the playground have no findings', async () => {
  await assertClean([...await read('playground/src/**/*.vue'), ...await read('playground/src/**/*.svelte'), ...await read('playground/src/angular-*.ts')])
})

test('the CLI templates have no findings', async () => {
  await assertClean(registry.flatMap(entry => entry.files.map(({ framework, name, content }) => ({ path: `${framework}/${name}`, content }))))
})

test('every component a rule names is exported by the adapters', async () => {
  const names = new Set(Object.values(components).flatMap(group => [...group.keys()]))
  for (const { component } of components.dialogHeadings.values()) names.add(component)
  for (const adapter of ['react', 'remix', 'solid', 'vue', 'svelte']) {
    const exports = new Set((await readComponentExports(`${root}packages/${adapter}/src/index.ts`)).map(({ exportName }) => exportName))
    assert.deepEqual([...names].filter(name => !exports.has(name)), [], `missing from @umstack/${adapter}`)
  }
})
