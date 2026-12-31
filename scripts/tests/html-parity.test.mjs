import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { htmlDifference } from '../../packages/core/test-support/html-difference.ts'
import { examples } from '../component-examples/inventory.mjs'
import { renderParityCases } from '../component-examples/parity-cases.mjs'
import { adapters, agree, unexplained, withReasons } from '../html-parity.mjs'

const directory = new URL('../../packages/core/test-support/html-parity/', import.meta.url)
const differences = JSON.parse(await readFile(new URL('differences.json', directory), 'utf8'))
const names = examples.map(example => example.components[0]).sort()

test('every example has shared HTML, and no file is left without an example', async () => {
  const files = (await readdir(directory)).filter(file => file.endsWith('.html')).map(file => file.slice(0, -5)).sort()
  assert.deepEqual(files, names)
})

test('every recorded difference belongs to an example and says why the adapter differs', () => {
  assert.deepEqual(unexplained(differences), [])
  for (const [name, byAdapter] of Object.entries(differences)) {
    assert.ok(names.includes(name), `${name} has no example`)
    for (const [id, { lines }] of Object.entries(byAdapter)) {
      assert.ok(adapters.includes(id), `${id} is not an adapter`)
      assert.ok(lines.length > 0 && lines.every(line => /^[-+] /.test(line)), `${name} in ${id} has no changed lines`)
    }
  }
})

test('every adapter renders every example in its suite', async () => {
  for (const id of adapters) {
    assert.deepEqual([...(await renderParityCases(id)).keys()].sort(), names, id)
    const tests = new URL(id === 'web' || id === 'remix' ? `../../packages/${id}/src/__tests__/` : `../../packages/${id}/tests/`, import.meta.url)
    const suite = (await readdir(tests)).find(file => /^examples\.test\.tsx?$/.test(file))
    assert.ok(suite, `@umstack/${id} does not run the documented examples`)
    assert.match(await readFile(new URL(suite, tests), 'utf8'), new RegExp(`htmlParityContract[\\s\\S]*\\('${id}', cases,`))
  }
})

test('the shared HTML is what most adapters render', () => {
  const byAdapter = Object.fromEntries(adapters.map(id => [id, '<p>\n  Saved\n</p>\n']))
  byAdapter.vue = byAdapter.web = '<p hidden>\n  Saved\n</p>\n'
  const result = agree(byAdapter, htmlDifference)
  assert.equal(result.shared, byAdapter.react)
  assert.deepEqual(result.differences, { vue: ['- <p>', '+ <p hidden>'], web: ['- <p>', '+ <p hidden>'] })
})

test('an update keeps the reason of a known difference and leaves a new one without a reason', () => {
  const next = withReasons({ vue: ['+ <hr>'], web: ['+ <br>'] }, { vue: { reason: 'Vue draws a line under the title.', lines: ['+ <hr class="old">'] } })
  assert.deepEqual(next, { vue: { reason: 'Vue draws a line under the title.', lines: ['+ <hr>'] }, web: { reason: '', lines: ['+ <br>'] } })
  assert.deepEqual(unexplained({ alert: next }), ['alert in web'])
})
