import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { createProject, run } from './support/project.mjs'

const CORE = '@umstack/core'
const REACT = '@umstack/react'
const manifest = { dependencies: { [CORE]: '^0.1.0', [REACT]: '^0.1.0', react: '^19.3.1', 'react-dom': '^19.3.1' } }
const entry = { 'src/main.tsx': "import '@umstack/core/css'\n" }

/** Files of installed packages. The key is the folder, with an optional `node_modules` before each name. */
function installed(packages) {
  return Object.fromEntries(Object.entries(packages).map(([folder, value]) => {
    const { version, ...rest } = typeof value === 'string' ? { version: value } : value
    return [`${folder}/package.json`, { name: folder.split('node_modules/').at(-1), version, ...rest }]
  }))
}

const adapter = version => ({ version, dependencies: { [CORE]: version }, peerDependencies: { react: '^19.3.1', 'react-dom': '^19.3.1' } })

function link(root, from, to) {
  mkdirSync(dirname(join(root, from)), { recursive: true })
  symlinkSync(join(root, to), join(root, from))
}

/** Runs doctor and returns the level and detail of each check by id. */
function diagnose(root, directory = '.') {
  const result = run(root, 'doctor', directory, '--json')
  assert.equal(result.stderr, '')
  const report = JSON.parse(result.stdout)
  assert.equal(result.status, report.ok ? 0 : 1)
  return { report, check: Object.fromEntries(report.checks.map(item => [item.id, item])), problems: report.checks.filter(item => item.level !== 'pass').map(item => item.id) }
}

test('npm: a healthy application passes', (t) => {
  const files = {
    'package.json': manifest,
    ...entry,
    ...installed({
      [`node_modules/${CORE}`]: '0.1.0',
      [`node_modules/${REACT}`]: adapter('0.1.0'),
      'node_modules/react': '19.3.1',
      'node_modules/react-dom': '19.3.1',
    }),
  }
  const result = run(createProject(t, files), 'doctor')
  assert.equal(result.status, 0, result.stdout)
  assert.match(result.stdout, /\[PASS\] umstack versions match[^]*All checks passed\./)

  // The installed versions count, not the ranges in package.json.
  const mixed = { ...files, ...installed({ 'node_modules/react-dom': '19.3.0', [`node_modules/${CORE}`]: '0.1.1' }) }
  assert.deepEqual(diagnose(createProject(t, mixed)).problems, ['version-alignment', 'peer-react-dom', 'react-pair-mismatch'])
})

test('npm: finds packages that the workspace root holds, and copies that a dependency brings', (t) => {
  const files = {
    'package.json': { workspaces: ['apps/*'] },
    'apps/web/package.json': { dependencies: { ...manifest.dependencies, widgets: '^1.0.0' } },
    'apps/web/src/main.tsx': entry['src/main.tsx'],
    ...installed({
      [`node_modules/${CORE}`]: '0.1.0',
      [`node_modules/${REACT}`]: adapter('0.1.0'),
      'node_modules/react': '19.3.1',
      'node_modules/react-dom': '19.3.1',
      'node_modules/widgets': { version: '1.0.0', dependencies: { [CORE]: '^0.2.0' } },
    }),
  }
  const healthy = diagnose(createProject(t, files), 'apps/web')
  assert.deepEqual(healthy.problems, [])
  assert.equal(healthy.report.packages[REACT].installed, '0.1.0')
  assert.equal(healthy.report.directory, 'apps/web')

  const nested = createProject(t, { ...files, ...installed({ [`node_modules/widgets/node_modules/${CORE}`]: '0.2.0' }) })
  const { check, problems } = diagnose(nested, 'apps/web')
  assert.deepEqual(problems, ['duplicate-packages'])
  assert.match(check['duplicate-packages'].detail, /0\.1\.0 for the application[^]*0\.2\.0 for widgets \(\.\.\/\.\.\/node_modules\/widgets/)

  const atRoot = diagnose(createProject(t, files))
  assert.deepEqual(atRoot.problems, ['packages'])
  assert.match(atRoot.check.packages.fix, /library doctor apps\/web/)
})

test('pnpm: follows links, ignores leftovers in the store and warns about a second copy of one version', (t) => {
  const store = 'node_modules/.pnpm'
  const root = createProject(t, {
    'package.json': manifest,
    ...entry,
    ...installed({
      [`${store}/core@0.1.0/node_modules/${CORE}`]: '0.1.0',
      [`${store}/react@0.1.0/node_modules/${REACT}`]: adapter('0.1.0'),
      [`${store}/core@0.0.9/node_modules/${CORE}`]: '0.0.9',
      'node_modules/react': '19.3.1',
      'node_modules/react-dom': '19.3.1',
    }),
  })
  link(root, `node_modules/${CORE}`, `${store}/core@0.1.0/node_modules/${CORE}`)
  link(root, `node_modules/${REACT}`, `${store}/react@0.1.0/node_modules/${REACT}`)
  link(root, `${store}/react@0.1.0/node_modules/${CORE}`, `${store}/core@0.1.0/node_modules/${CORE}`)
  assert.deepEqual(diagnose(root).problems, [])

  const twice = createProject(t, {
    'package.json': manifest,
    ...entry,
    ...installed({
      [`node_modules/${CORE}`]: '0.1.0',
      [`node_modules/${REACT}`]: adapter('0.1.0'),
      [`node_modules/${REACT}/node_modules/${CORE}`]: '0.1.0',
      'node_modules/react': '19.3.1',
      'node_modules/react-dom': '19.3.1',
    }),
  })
  const { report, check } = diagnose(twice)
  assert.equal(report.ok, true)
  assert.equal(check['duplicate-packages'].level, 'warn')
})

test('reads the lockfile of each package manager when nothing is installed', (t) => {
  const lockfiles = {
    'pnpm-lock.yaml': "packages:\n\n  '@umstack/core@0.1.0':\n    resolution: {}\n\n  '@umstack/core@0.1.2':\n    resolution: {}\n",
    'package-lock.json': JSON.stringify({ packages: { 'node_modules/@umstack/core': { version: '0.1.0' }, 'node_modules/widgets/node_modules/@umstack/core': { version: '0.1.2' } } }, null, 2),
    'yarn.lock': '"@umstack/core@npm:0.1.0":\n  version: 0.1.0\n\n"@umstack/core@npm:^0.1.2, @umstack/core@npm:0.1.2":\n  version: 0.1.2\n',
    'bun.lock': '{ "packages": {\n "@umstack/core": ["@umstack/core@0.1.0", ""],\n "widgets/@umstack/core": ["@umstack/core@0.1.2", ""],\n} }',
  }
  for (const [name, content] of Object.entries(lockfiles)) {
    const alone = diagnose(createProject(t, { 'package.json': manifest, ...entry, [name]: content }))
    assert.deepEqual(alone.problems, ['duplicate-packages'], name)
    assert.match(alone.check['duplicate-packages'].detail, /@umstack\/core: 0\.1\.0, 0\.1\.2/)
    assert.equal(alone.check['duplicate-packages'].level, 'error')

    // The other version may belong to another application of the workspace.
    const workspace = createProject(t, { 'apps/web/package.json': manifest, 'apps/web/src/main.tsx': entry['src/main.tsx'], [name]: content })
    assert.equal(diagnose(workspace, 'apps/web').check['duplicate-packages'].level, 'warn')
  }
  const classic = 'yarn lockfile v1\n\n"@umstack/core@^0.1.0":\n  version "0.1.0"\n'
  assert.deepEqual(diagnose(createProject(t, { 'package.json': manifest, ...entry, 'yarn.lock': classic })).problems, [])
})

test('finds different versions, old peers and missing styles', (t) => {
  const root = createProject(t, {
    'package.json': { dependencies: { [CORE]: '^0.1.0', [REACT]: '^0.2.0', react: '^18.2.0', 'react-dom': '^19.3.1' } },
    'src/main.tsx': "// import '@umstack/core/css'\nimport { Button } from '@umstack/react'\n",
    'yarn.lock': '',
  })
  const { check, problems } = diagnose(root)
  assert.deepEqual(problems, ['version-alignment', 'peer-react', 'react-pair-mismatch', 'styles'])
  assert.equal(check['peer-react'].fix, "yarn add 'react@^19.3.1'")
})

test('does not guess about ranges that may fit', (t) => {
  for (const [core, react] of [['workspace:*', 'workspace:^'], ['catalog:', 'catalog:ui'], ['>=0.1.0', '^0.1.0'], ['0.1.x', '~0.1.4'], ['file:../core', '^0.1.0']]) {
    const root = createProject(t, {
      'package.json': { dependencies: { [CORE]: core, [REACT]: react, react: '^18.0.0 || ^19.0.0', 'react-dom': '19' } },
      ...entry,
      'package-lock.json': '{}',
    })
    assert.deepEqual(diagnose(root).problems, [], core)
  }
})

test('does not print private addresses or the place of the project', (t) => {
  const root = createProject(t, {
    'package.json': { dependencies: { ...manifest.dependencies, [REACT]: 'git+https://user:s3cret@example.com/react.git' } },
    ...entry,
  })
  for (const options of [[], ['--json']]) {
    const { stdout } = run(root, 'doctor', ...options)
    assert.doesNotMatch(stdout, /s3cret|example\.com/)
    assert.ok(!stdout.includes(root))
  }
})

test('finds styles in stylesheets, components, angular.json and linked workspace packages', (t) => {
  const styles = files => diagnose(createProject(t, { 'package.json': manifest, 'package-lock.json': '{}', ...files })).check.styles.level
  assert.equal(styles({ 'src/app.css': '@import url(@umstack/core/css);' }), 'pass')
  assert.equal(styles({ 'src/App.vue': "<script setup>import '@umstack/core/css/index.css'</script>" }), 'pass')
  assert.equal(styles({ 'angular.json': { styles: ['node_modules/@umstack/core/dist/index.css'] } }), 'pass')
  assert.equal(styles({ 'src/main.ts': "import '@umstack/web'" }), 'pass')
  assert.equal(styles({ 'src/app.css': "/* @import '@umstack/core/css'; */" }), 'error')
  // One component stylesheet does not bring the theme.
  assert.equal(styles({ 'src/app.css': "@import '@umstack/core/css/button';" }), 'error')

  const root = createProject(t, {
    'apps/web/package.json': { dependencies: { ...manifest.dependencies, '@acme/ui': 'workspace:*' } },
    'packages/ui/package.json': { name: '@acme/ui', version: '1.0.0' },
    'packages/ui/src/index.ts': "import '@umstack/core/css'\n",
  })
  link(root, 'apps/web/node_modules/@acme/ui', 'packages/ui')
  assert.match(diagnose(root, 'apps/web').check.styles.detail, /@acme\/ui/)
})

test('finds a missing core and React next to Remix', (t) => {
  const root = createProject(t, {
    'package.json': { dependencies: { '@umstack/remix': '^0.1.0', '@remix-run/component': '^1.4.0', react: '^19.3.1' } },
    ...entry,
    'package-lock.json': '{}',
  })
  assert.deepEqual(diagnose(root).problems, ['core-missing', 'remix-not-react'])
})

test('stays calm in a project without umstack', (t) => {
  const result = run(createProject(t, { 'package.json': { dependencies: { react: '^18.0.0' } }, 'package-lock.json': '{}' }), 'doctor')
  assert.equal(result.status, 0)
  assert.match(result.stdout, /No @umstack\/\* packages found[^]*npm install @umstack\/core @umstack\/react/)
  assert.doesNotMatch(result.stdout, /FAIL/)
})

test('explains a package.json that is missing or broken', (t) => {
  assert.match(run(createProject(t, {}), 'doctor').stdout, /Missing package\.json/)
  for (const content of ['null', '[]', '{ "name": ']) {
    const result = run(createProject(t, { 'package.json': content }), 'doctor')
    assert.equal(result.status, 1)
    assert.match(result.stdout, /package\.json cannot be read/)
    assert.equal(result.stderr, '')
  }
  const missing = run(createProject(t, {}), 'doctor', 'does-not-exist')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /Not a directory/)
})
