import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { registry } from '../src/registry.ts'
import { createProject, snapshot, write } from './support/project.mjs'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))

function project(t) {
  const directory = mkdtempSync(join(tmpdir(), 'umstack-cli-test-'))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  return directory
}

/** Runs `add` for Remix, for the checks that do not depend on the framework. */
function add(directory, ...args) {
  return run(directory, 'add', '--framework', 'remix', ...args)
}

function run(directory, ...args) {
  const result = spawnSync(process.execPath, [executable, ...args], {
    cwd: directory,
    encoding: 'utf8',
    timeout: 10_000,
  })
  assert.ifError(result.error)
  assert.equal(result.signal, null, result.stderr)
  return result
}

test('shows usage without writing files when invoked with no command or --help', (t) => {
  const directory = project(t)

  for (const args of [[], ['--help']]) {
    const result = run(directory, ...args)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /add <component\.\.\.>\s+Copy starter components/)
    assert.match(result.stdout, /list\s+Show available components/)
    assert.match(result.stdout, /--output <dir>\s+Output directory \(default: components\)/)
    assert.equal(result.stderr, '')
  }
  assert.deepEqual(readdirSync(directory), [])
})

test('listing components succeeds without creating project files', (t) => {
  const directory = project(t)
  const result = run(directory, 'list')

  assert.equal(result.status, 0, result.stderr)
  for (const name of ['counter', 'toggle']) {
    assert.match(result.stdout, new RegExp(`${name} — .+\\n +web, react, remix, vue, svelte, solid, angular\\n`))
  }
  assert.equal(result.stderr, '')
  assert.deepEqual(readdirSync(directory), [])
})

test('add without component names fails without creating an output directory', (t) => {
  const directory = project(t)
  const result = run(directory, 'add', '--output', 'nested/components')

  assert.equal(result.status, 1)
  assert.match(result.stderr, /Usage: library add/)
  assert.equal(result.stdout, '')
  assert.deepEqual(readdirSync(directory), [])
})

test('unknown components fail with available names and no generated files', (t) => {
  const directory = project(t)
  const result = run(directory, 'add', 'does-not-exist')

  assert.equal(result.status, 1)
  assert.match(result.stderr, /Unknown component: does-not-exist/)
  assert.match(result.stderr, /Available: counter, toggle/)
  assert.deepEqual(readdirSync(directory), [])
})

test('unknown commands fail with usage guidance instead of printing help successfully', (t) => {
  const directory = project(t)
  const result = run(directory, 'ad', 'counter')

  assert.equal(result.status, 1)
  assert.match(result.stderr, /Unknown command: ad/)
  assert.match(result.stderr, /library --help/)
  assert.equal(result.stdout, '')
  assert.deepEqual(readdirSync(directory), [])
})

test('help aliases print usage successfully', (t) => {
  const directory = project(t)
  for (const flag of ['help', '-h']) {
    const result = run(directory, flag)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /add <component\.\.\.>\s+Copy starter components/)
    assert.match(result.stdout, /npx @umstack\/cli add counter/)
  }
  assert.deepEqual(readdirSync(directory), [])
})

test('an unknown name anywhere in the request writes no files', (t) => {
  const directory = project(t)
  const result = run(directory, 'add', 'counter', 'does-not-exist', 'toggle', 'also-missing')

  assert.equal(result.status, 1)
  assert.match(result.stderr, /Unknown component: does-not-exist/)
  assert.match(result.stderr, /Unknown component: also-missing/)
  assert.equal(result.stdout, '')
  assert.deepEqual(readdirSync(directory), [])
})

for (const flag of ['-o', '--output', '--output=']) {
  test(`${flag} without a value fails instead of treating the flag as a component`, (t) => {
    const directory = project(t)
    const result = run(directory, 'add', 'counter', flag)

    assert.equal(result.status, 1)
    assert.match(result.stderr, /Missing value for (-o|--output)/)
    assert.doesNotMatch(result.stderr, /Unknown component/)
    assert.deepEqual(readdirSync(directory), [])
  })
}

test('--output=<dir> selects the output directory', (t) => {
  const directory = project(t)
  const result = add(directory, '--output=src/ui', 'toggle')

  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(readdirSync(join(directory, 'src/ui')), ['toggle.tsx'])
})

test('copies multiple templates to the default directory without changing the consumer manifest', (t) => {
  const directory = project(t)
  const manifest = '{"name":"consumer","private":true}\n'
  writeFileSync(join(directory, 'package.json'), manifest)

  const result = add(directory, 'counter', 'toggle')

  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(readdirSync(join(directory, 'components')).sort(), ['counter.tsx', 'toggle.tsx'])
  assert.match(readFileSync(join(directory, 'components/counter.tsx'), 'utf8'), /export function Counter\(/)
  assert.match(readFileSync(join(directory, 'components/toggle.tsx'), 'utf8'), /export function Toggle\(/)
  assert.equal(readFileSync(join(directory, 'package.json'), 'utf8'), manifest)
  assert.deepEqual(readdirSync(directory).sort(), ['components', 'package.json'])
  assert.equal(result.stdout.split('@remix-run/component').length - 1, 1)
})

for (const flag of ['-o', '--output']) {
  test(`${flag} creates a nested output path containing spaces`, (t) => {
    const directory = project(t)
    const output = 'src/shared components'
    const result = add(directory, flag, output, 'toggle')

    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(readdirSync(join(directory, output)), ['toggle.tsx'])
    assert.deepEqual(readdirSync(directory), ['src'])
    assert.match(result.stdout, /created src[/\\]shared components[/\\]toggle\.tsx/)
  })
}

test('accepts an absolute output path', (t) => {
  const directory = project(t)
  const destination = project(t)
  const result = add(directory, 'counter', '--output', destination)

  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(readdirSync(destination), ['counter.tsx'])
  assert.deepEqual(readdirSync(directory), [])
})

test('preserves existing component bytes while still creating missing components', (t) => {
  const directory = project(t)
  const output = join(directory, 'components')
  const custom = Buffer.from('consumer edits\r\n\x00\xff', 'latin1')
  mkdirSync(output)
  writeFileSync(join(output, 'counter.tsx'), custom)
  writeFileSync(join(output, 'unrelated.txt'), 'keep me')

  const result = add(directory, 'counter', 'toggle')

  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(readFileSync(join(output, 'counter.tsx')), custom)
  assert.equal(readFileSync(join(output, 'unrelated.txt'), 'utf8'), 'keep me')
  assert.match(result.stdout, /skip counter\.tsx \(already exists\)/)
  assert.match(result.stdout, /created components[/\\]toggle\.tsx/)
  assert.deepEqual(readdirSync(output).sort(), ['counter.tsx', 'toggle.tsx', 'unrelated.txt'])
})

test('repeated requests and reruns skip copies and report each dependency once', (t) => {
  const directory = project(t)
  const first = add(directory, 'counter', 'counter', 'toggle')
  assert.equal(first.status, 0, first.stderr)
  const original = readFileSync(join(directory, 'components/counter.tsx'))
  const repeated = add(directory, 'counter', 'toggle', 'counter')

  assert.equal(repeated.status, 0, repeated.stderr)
  assert.deepEqual(readFileSync(join(directory, 'components/counter.tsx')), original)
  assert.equal((first.stdout.match(/created /g) ?? []).length, 2)
  // A name repeated in one request is copied once, not reported as an existing file.
  assert.equal((first.stdout.match(/skip /g) ?? []).length, 0)
  assert.equal((repeated.stdout.match(/skip /g) ?? []).length, 2)
  assert.doesNotMatch(repeated.stdout, /created /)
  for (const result of [first, repeated]) {
    assert.equal(result.stdout.split('@remix-run/component').length - 1, 1)
  }
})

test('an output path occupied by a file fails without altering that file', (t) => {
  const directory = project(t)
  const content = 'existing consumer file\n'
  writeFileSync(join(directory, 'components'), content)
  const result = add(directory, 'counter')

  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /ENOTDIR/)
  assert.equal(readFileSync(join(directory, 'components'), 'utf8'), content)
  assert.deepEqual(readdirSync(directory), ['components'])
})

const frameworks = {
  web: ['@umstack/web', ['counter.ts', 'toggle.ts']],
  react: ['react', ['counter.tsx', 'toggle.tsx']],
  remix: ['@remix-run/component', ['counter.tsx', 'toggle.tsx']],
  vue: ['vue', ['Counter.vue', 'Toggle.vue']],
  svelte: ['svelte', ['Counter.svelte', 'Toggle.svelte']],
  solid: ['solid-js', ['counter.tsx', 'toggle.tsx']],
  angular: ['@angular/core', ['counter.ts', 'toggle.ts']],
}

for (const [framework, [dependency, files]] of Object.entries(frameworks)) {
  test(`add writes the ${framework} version in a ${framework} project, also from a folder below it`, (t) => {
    const expected = registry.map(entry => entry.files.find(file => file.framework === framework).content)
    for (const name of new Set([dependency, `@umstack/${framework}`])) {
      const root = createProject(t, { 'package.json': { dependencies: { [name]: '1.0.0' } }, 'src/pages/keep.txt': '' })
      for (const directory of [root, join(root, 'src/pages')]) {
        const result = run(directory, 'add', 'counter', 'toggle')
        assert.equal(result.status, 0, result.stderr)
        assert.deepEqual(readdirSync(join(directory, 'components')).sort(), files)
        assert.deepEqual(files.map(file => readFileSync(join(directory, 'components', file), 'utf8')), expected)
        assert.match(result.stdout, new RegExp(`framework: ${framework}\\n`))
        assert.equal(result.stdout.split(`\n  ${dependency}\n`).length - 1, 1)
      }
    }
  })
}

test('the umstack adapter of a project decides when other frameworks are installed too', (t) => {
  const root = createProject(t, { 'package.json': { dependencies: { '@umstack/vue': '1.0.0', vue: '3.5.0' }, devDependencies: { react: '19.0.0' } } })
  const result = run(root, 'add', 'toggle')
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(readdirSync(join(root, 'components')), ['Toggle.vue'])
})

test('add stops before writing when the framework is not certain, and --framework decides', (t) => {
  const cases = [
    [{}, /no package\.json/],
    [{ 'package.json': { dependencies: { express: '5.0.0' } } }, /names no framework/],
    [{ 'package.json': { dependencies: { react: '19.0.0' }, devDependencies: { vue: '3.5.0' } } }, /more than one framework: react, vue/],
    [{ 'package.json': { dependencies: { '@umstack/solid': '1.0.0', '@umstack/react': '1.0.0' } } }, /more than one framework: react, solid/],
    [{ 'package.json': '{ "name": ' }, /package\.json cannot be read/],
  ]
  for (const [files, message] of cases) {
    // Git marks the end of the repository, so a package.json above the test folder is never used.
    const root = createProject(t, { '.git/HEAD': '', ...files })
    const before = snapshot(root)
    const result = run(root, 'add', 'counter')
    assert.equal(result.status, 1)
    assert.match(result.stderr, message)
    assert.match(result.stderr, /--framework <name>.*web, react, remix, vue, svelte, solid, angular/)
    assert.equal(result.stdout, '')
    assert.deepEqual(snapshot(root), before)

    for (const option of [['--framework', 'svelte'], ['--framework=svelte']]) {
      const chosen = run(root, 'add', 'counter', ...option, '-o', option.join(''))
      assert.equal(chosen.status, 0, chosen.stderr)
      assert.deepEqual(readdirSync(join(root, option.join(''))), ['Counter.svelte'])
    }
  }
})

test('add uses the closest package.json and does not look above the repository', (t) => {
  const root = createProject(t, {
    'package.json': { dependencies: { react: '19.0.0' } },
    'apps/web/package.json': { name: 'web' },
    'nested/.git/HEAD': '',
  })
  const inner = run(join(root, 'apps/web'), 'add', 'counter')
  assert.equal(inner.status, 1)
  assert.match(inner.stderr, /names no framework/)
  write(root, { 'apps/web/package.json': { dependencies: { vue: '3.5.0' } } })
  assert.equal(run(join(root, 'apps/web'), 'add', 'counter').status, 0)
  assert.deepEqual(readdirSync(join(root, 'apps/web/components')), ['Counter.vue'])
  assert.match(run(join(root, 'nested'), 'add', 'counter').stderr, /no package\.json/)
})

test('add refuses an unknown or missing framework without writing', (t) => {
  const root = createProject(t, { 'package.json': { dependencies: { react: '19.0.0' } } })
  const before = snapshot(root)
  for (const [options, message] of [
    [['--framework', 'jquery'], /Unknown framework: jquery\nAvailable: web, react, remix/],
    [['--framework'], /Missing value for --framework/],
    [['--framework='], /Missing value for --framework/],
  ]) {
    const result = run(root, 'add', 'counter', ...options)
    assert.equal(result.status, 1)
    assert.match(result.stderr, message)
    assert.deepEqual(snapshot(root), before)
  }
})
