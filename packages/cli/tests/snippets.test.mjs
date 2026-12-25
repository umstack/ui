import assert from 'node:assert/strict'
import { symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { createProject, read, run, snapshot, write } from './support/project.mjs'

const path = '.vscode/umstack.code-snippets'

test('previews, writes once and leaves other editor files alone', (t) => {
  const root = createProject(t, { '.vscode/settings.json': '{ "editor.tabSize": 2 }', '.vscode/own.code-snippets': '{}' })
  const before = snapshot(root)
  assert.match(run(root, 'snippets').stdout, /Would create \.vscode\/umstack\.code-snippets/)
  run(root, 'snippets', '--write', '--dry-run')
  assert.deepEqual(snapshot(root), before)

  assert.match(run(root, 'snippets', '--write').stdout, /Created \.vscode\/umstack\.code-snippets/)
  const written = snapshot(root)
  assert.deepEqual({ ...written, [path]: undefined }, { ...before, [path]: undefined })
  const [header, ...json] = read(root, path).split('\n')
  assert.match(header, /^\/\/ Written by `library snippets`/)
  assert.ok(JSON.parse(json.join('\n'))['umstack: Button'])

  assert.match(run(root, 'snippets', '--write').stdout, /is up to date/)
  assert.deepEqual(snapshot(root), written)
})

test('replaces an older file of its own, also with other line endings', (t) => {
  // The checksum of `{}` with a line break.
  const older = '// Written by `library snippets` (ca3d163bab055381). Keep your own snippets in another file.\n{}\n'
  for (const text of [older, older.replaceAll('\n', '\r\n')]) {
    const root = createProject(t, { [path]: text })
    assert.match(run(root, 'snippets').stdout, /Would update/)
    assert.match(run(root, 'snippets', '--write').stdout, /Updated/)
    assert.match(read(root, path), /umstack: Button/)
  }
})

test('never replaces a file that a person wrote or changed', (t) => {
  const root = createProject(t, {})
  run(root, 'snippets', '--write')
  const changed = read(root, path).replace('"umstack: Button"', '"My button"')
  for (const text of [changed, '{ "Mine": {} }', '']) {
    write(root, { [path]: text })
    const result = run(root, 'snippets', '--write')
    assert.equal(result.status, 1)
    assert.match(result.stderr, /It was left as it is/)
    assert.equal(read(root, path), text)
  }
  assert.equal(run(root, 'snippets', '--write', '--output', '.vscode/other.code-snippets').status, 0)
})

test('does not write outside the project', (t) => {
  const outside = createProject(t, {})
  const root = createProject(t, {})
  symlinkSync(outside, join(root, '.vscode'))
  for (const options of [[], ['--output', '../other.code-snippets']]) {
    const result = run(root, 'snippets', '--write', ...options)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /leads out of/)
  }
  assert.deepEqual(snapshot(outside), {})
})
