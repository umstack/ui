import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { collectWorkspaceCatalog } from '../component-catalog-source.mjs'
import { readComponentUrls, renderTemplateFile } from '../figma-code-connect.mjs'
import { checkReactTypes } from './support/check-types.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const committedUrls = JSON.parse(readFileSync(join(root, 'docs/figma/component-urls.json'), 'utf8'))
const reactComponents = collectWorkspaceCatalog().adapters.react
const url = 'https://www.figma.com/design/TESTONLY/Library?node-id=1-2'

/** Runs a template the way Figma does. `pick` chooses the value of a Figma variant. */
function renderExample(template, pick) {
  const layer = { getEnum: (name, values) => pick(Object.values(values)), getBoolean: () => true, getString: name => name }
  const figma = { selectedInstance: layer, code: (strings, ...values) => String.raw({ raw: strings }, ...values) }
  const body = template.replace("import figma from 'figma'", '').replace('export default', 'return')
  return new Function('figma', body)(figma)
}

test('the committed links are valid, and the config reads the folder that the script writes', () => {
  assert.deepEqual(readComponentUrls(committedUrls, reactComponents).errors, [])
  const { codeConnect } = JSON.parse(readFileSync(join(root, 'docs/figma/figma.config.json'), 'utf8'))
  assert.deepEqual(codeConnect.include, ['docs/figma/code-connect/*.figma.ts'])
})

test('reports links and names that cannot be used', () => {
  const read = urls => readComponentUrls(urls, reactComponents)
  assert.deepEqual(read({ Button: url, Input: null }), { linked: [{ component: 'Button', url }], errors: [] })
  assert.equal(read({ Button: 'https://figma.com/file/AbC123/Design-System?t=abc&node-id=1%3A2' }).errors.length, 0)
  for (const wrong of ['https://www.figma.com/design/AbC123/Library', 'https://example.com/design/AbC123?node-id=1-2', '', `${url}\nalert(1)`]) {
    assert.match(read({ Button: wrong }).errors[0], /^Button: this is not a link/)
  }
  assert.match(read({ Buton: url }).errors[0], /^Buton: @umstack\/react has no such component/)
})

test('every example compiles against @umstack/react for each value of its Figma properties', () => {
  const files = {}
  for (const component of [...Object.keys(committedUrls), 'Skeleton']) {
    const template = renderTemplateFile({ component, url })
    assert.ok(template.startsWith(`// url=${url}\n// component=${component}\nimport figma from 'figma'\n`))
    for (let index = 0; index < 7; index++) {
      const { example, imports } = renderExample(template, values => values[index % values.length])
      files[`${component}-${index}.tsx`] = [
        ...imports,
        'declare const open: boolean, setOpen: (open: boolean) => void, options: { value: string, label: string }[]',
        `export const example = ${example}`,
        'void [open, setOpen, options]',
      ].join('\n')
    }
  }
  assert.equal(checkReactTypes(files), '')
})

test('writes files only for linked components and keeps files that are already there', (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'umstack-figma-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const urls = join(directory, 'urls.json')
  const output = join(directory, 'out')
  const run = (content) => {
    writeFileSync(urls, JSON.stringify(content))
    return spawnSync(process.execPath, [join(root, 'scripts/export-figma-connect.mjs'), urls, output], { encoding: 'utf8' })
  }

  assert.match(run(committedUrls).stdout, /No component has a Figma link yet/)
  assert.equal(run({ Button: url, Input: 'wrong' }).status, 1)
  assert.equal(existsSync(output), false)

  assert.equal(run({ Button: url, Input: null }).status, 0)
  assert.deepEqual(readdirSync(output), ['button.figma.ts'])
  writeFileSync(join(output, 'button.figma.ts'), 'adapted by hand')
  assert.match(run({ Button: url, Chip: url }).stdout, /kept +button\.figma\.ts\ncreated chip\.figma\.ts/)
  assert.equal(readFileSync(join(output, 'button.figma.ts'), 'utf8'), 'adapted by hand')
})
