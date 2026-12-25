import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))

function createApp(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'umstack-doctor-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  return root
}

function runDoctor(root, ...args) {
  const result = spawnSync(process.execPath, [executable, 'doctor', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 15_000,
  })
  assert.ifError(result.error)
  return result
}

test('passes on a healthy React app with aligned versions, peers, and shared CSS', (t) => {
  const root = createApp(t, {
    'package.json': JSON.stringify({
      name: 'healthy-react-app',
      dependencies: {
        '@umstack/core': '^0.1.0',
        '@umstack/react': '^0.1.0',
        react: '^19.3.1',
        'react-dom': '^19.3.1',
      },
    }),
    'src/main.tsx': "import '@umstack/core/css'\nimport { Button } from '@umstack/react'\nexport const App = () => <Button>Save</Button>\n",
  })

  const result = runDoctor(root, '--json')
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const report = JSON.parse(result.stdout)
  assert.equal(report.ok, true)
  assert.ok(report.checks.some(c => c.id === 'styles' && c.level === 'pass'))
  assert.ok(report.checks.some(c => c.id === 'version-alignment' && c.level === 'pass'))
  assert.ok(report.checks.some(c => c.id === 'duplicate-packages' && c.level === 'pass'))
})

test('passes for a Web Components app that loads styles via @umstack/web root import', (t) => {
  const root = createApp(t, {
    'package.json': JSON.stringify({
      name: 'healthy-web-app',
      dependencies: {
        '@umstack/core': '0.1.0',
        '@umstack/web': '0.1.0',
      },
    }),
    'src/main.ts': "import '@umstack/web'\n",
  })

  const result = runDoctor(root)
  assert.equal(result.status, 0, result.stdout)
  assert.match(result.stdout, /Shared styles loaded via @umstack\/web/)
  assert.match(result.stdout, /All checks passed/)
})

test('fails when core and adapter versions mismatch, styles are missing, or peers are outdated', (t) => {
  const root = createApp(t, {
    'package.json': JSON.stringify({
      name: 'broken-app',
      dependencies: {
        '@umstack/core': '^0.1.0',
        '@umstack/react': '^0.2.0',
        react: '^18.2.0',
        'react-dom': '^19.3.1',
      },
    }),
    'src/main.tsx': "import { Button } from '@umstack/react'\nexport const App = () => <Button>Save</Button>\n",
  })

  const result = runDoctor(root, '--json')
  assert.equal(result.status, 1)
  const report = JSON.parse(result.stdout)
  assert.equal(report.ok, false)
  const byId = new Map(report.checks.map(c => [c.id, c]))
  assert.equal(byId.get('version-alignment')?.level, 'error')
  assert.equal(byId.get('peer-react')?.level, 'error')
  assert.equal(byId.get('react-pair-mismatch')?.level, 'error')
  assert.equal(byId.get('styles')?.level, 'error')
})

test('detects missing @umstack/core and Remix + React conflict', (t) => {
  const root = createApp(t, {
    'package.json': JSON.stringify({
      name: 'mixed-remix-app',
      dependencies: {
        '@umstack/remix': '^0.1.0',
        '@remix-run/component': '^1.4.0',
        react: '^19.3.1',
      },
    }),
    'src/main.tsx': "import '@umstack/core/css'\n",
  })

  const result = runDoctor(root, '--json')
  assert.equal(result.status, 1)
  const report = JSON.parse(result.stdout)
  const byId = new Map(report.checks.map(c => [c.id, c]))
  assert.equal(byId.get('core-missing')?.level, 'error')
  assert.equal(byId.get('remix-not-react')?.level, 'warn')
})

test('detects duplicate @umstack/* packages in nested node_modules and lockfiles', (t) => {
  const nestedRoot = createApp(t, {
    'package.json': JSON.stringify({
      name: 'dup-node-modules',
      dependencies: {
        '@umstack/core': '0.1.0',
        '@umstack/web': '0.1.0',
      },
    }),
    'src/main.ts': "import '@umstack/web'\n",
    'node_modules/@umstack/core/package.json': JSON.stringify({ name: '@umstack/core', version: '0.1.0' }),
    'node_modules/@umstack/web/package.json': JSON.stringify({ name: '@umstack/web', version: '0.1.0' }),
    'node_modules/some-dep/node_modules/@umstack/core/package.json': JSON.stringify({ name: '@umstack/core', version: '0.2.0' }),
  })

  const nestedResult = runDoctor(nestedRoot, '--json')
  assert.equal(nestedResult.status, 1)
  const nestedReport = JSON.parse(nestedResult.stdout)
  const dupCheck = nestedReport.checks.find(c => c.id === 'duplicate-packages')
  assert.equal(dupCheck?.level, 'error')
  assert.match(dupCheck?.detail ?? '', /@umstack\/core/)
  assert.match(dupCheck?.detail ?? '', /0\.1\.0/)
  assert.match(dupCheck?.detail ?? '', /0\.2\.0/)

  const lockRoot = createApp(t, {
    'package.json': JSON.stringify({
      name: 'dup-lockfile',
      dependencies: {
        '@umstack/core': '^0.1.0',
        '@umstack/web': '^0.1.0',
      },
    }),
    'src/main.ts': "import '@umstack/web'\n",
    'pnpm-lock.yaml': [
      'lockfileVersion: 9.0',
      'packages:',
      "  '@umstack/core@0.1.0': {}",
      "  '@umstack/core@0.1.2': {}",
    ].join('\n'),
  })

  const lockResult = runDoctor(lockRoot, '--json')
  assert.equal(lockResult.status, 1)
  const lockReport = JSON.parse(lockResult.stdout)
  const lockDup = lockReport.checks.find(c => c.id === 'duplicate-packages')
  assert.equal(lockDup?.level, 'error')
  assert.match(lockDup?.detail ?? '', /0\.1\.0, 0\.1\.2/)
})

test('fails cleanly on missing package.json or invalid directory', (t) => {
  const emptyRoot = createApp(t, {})
  const missingManifest = runDoctor(emptyRoot)
  assert.equal(missingManifest.status, 1)
  assert.match(missingManifest.stdout, /Missing package\.json/)

  const missingDir = runDoctor(emptyRoot, 'does-not-exist')
  assert.equal(missingDir.status, 1)
  assert.match(missingDir.stderr, /Not a directory/)
})
