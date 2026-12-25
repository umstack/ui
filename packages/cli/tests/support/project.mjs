import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const executable = fileURLToPath(new URL('../../dist/index.js', import.meta.url))

/** A temporary project. Objects are written as JSON. */
export function createProject(t, files) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'umstack-cli-')))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  write(root, files)
  return root
}

export function write(root, files) {
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), typeof content === 'object' && !Buffer.isBuffer(content) ? JSON.stringify(content) : content)
  }
}

/** Commits everything in the project. */
export function commit(root) {
  for (const args of [['init', '--quiet'], ['add', '--all'], ['commit', '--quiet', '--allow-empty', '--message', 'start']]) {
    const result = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
  }
  return root
}

export function run(cwd, ...args) {
  const result = spawnSync(process.execPath, [executable, ...args], { cwd, encoding: 'utf8', timeout: 20_000 })
  assert.ifError(result.error)
  return result
}

export const read = (root, path) => readFileSync(join(root, path), 'utf8')

/** The text of every file, to show that a command changed nothing. */
export function snapshot(root) {
  return Object.fromEntries(readdirSync(root, { recursive: true })
    .filter(path => path.split(/[\\/]/)[0] !== '.git' && statSync(join(root, path)).isFile())
    .sort()
    .map(path => [path, readFileSync(join(root, path), 'latin1')]))
}
