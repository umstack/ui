import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { it } from 'node:test'

const root = resolve(import.meta.dirname, '../..')

it('renders every component that the Next.js guide lists for Server Components', () => {
  const guide = readFileSync(resolve(root, 'docs/frameworks/nextjs.md'), 'utf8')
  const listed = [...guide.matchAll(/^\| `(@umstack\/react\/[a-z-]+)` \| (.+) \|$/gm)]
    .flatMap(([, specifier, names]) => [...names.matchAll(/`(\w+)`/g)].map(([, name]) => [specifier, name]))
  assert.ok(listed.length > 30, 'The table of the guide was not found')

  // Imports resolve from the folder of the script, and only packages/react has React.
  const script = resolve(root, 'packages/react/dist/.render-server-components.mjs')
  copyFileSync(resolve(import.meta.dirname, 'support/render-server-components.mjs'), script)
  try {
    const run = argument => JSON.parse(spawnSync(process.execPath, ['--conditions=react-server', script, JSON.stringify(argument)], { encoding: 'utf8' }).stdout)
    assert.deepEqual(run(listed), {})
    // Proves that the check can fail.
    assert.equal(Object.keys(run([['@umstack/react/input', 'Input'], ['@umstack/react/button', 'Button']])).length, 2)
  } finally {
    rmSync(script)
  }
})
