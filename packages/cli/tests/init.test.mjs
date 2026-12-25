import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))

function createApp(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'umstack-init-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  return root
}

function runInit(root, ...args) {
  const result = spawnSync(process.execPath, [executable, 'init', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 15_000,
  })
  assert.ifError(result.error)
  return result
}

test('previews by default without writing files, writes with --write, and is idempotent on rerun', (t) => {
  const entryBefore = "'use client'\nimport { createRoot } from 'react-dom/client'\n"
  const root = createApp(t, {
    'package.json': JSON.stringify({
      name: 'sample-react',
      dependencies: { '@umstack/core': '^0.1.0', '@umstack/react': '^0.1.0', react: '^19.3.1', 'react-dom': '^19.3.1' },
    }),
    'src/main.tsx': entryBefore,
  })

  // 1. Default dry run writes nothing
  const preview = runInit(root, '--accent', '#2563eb')
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /would create src\/styles\/umstack-theme\.css/)
  assert.match(preview.stdout, /would update src\/main\.tsx/)
  assert.match(preview.stdout, /This was a dry run/)
  assert.equal(existsSync(join(root, 'src/styles/umstack-theme.css')), false)
  assert.equal(readFileSync(join(root, 'src/main.tsx'), 'utf8'), entryBefore)

  // 2. --dry-run overrides --write
  const forcedDry = runInit(root, '--write', '--dry-run', '--accent', '#2563eb')
  assert.equal(forcedDry.status, 0, forcedDry.stderr)
  assert.equal(existsSync(join(root, 'src/styles/umstack-theme.css')), false)

  // 3. --write applies changes cleanly after 'use client'
  const written = runInit(root, '--write', '--accent', '#2563eb')
  assert.equal(written.status, 0, written.stderr)
  assert.match(written.stdout, /created src\/styles\/umstack-theme\.css/)
  assert.match(written.stdout, /updated src\/main\.tsx/)

  const themeAfter = readFileSync(join(root, 'src/styles/umstack-theme.css'), 'utf8')
  assert.match(themeAfter, /--um-primary: #2563eb;/)
  assert.match(themeAfter, /\[data-theme="dark"\]/)

  const entryAfter = readFileSync(join(root, 'src/main.tsx'), 'utf8')
  assert.equal(
    entryAfter,
    "'use client'\nimport '@umstack/core/css'\nimport './styles/umstack-theme.css'\nimport { createRoot } from 'react-dom/client'\n",
  )

  // 4. Second run with --write changes nothing (idempotent)
  const second = runInit(root, '--write', '--accent', '#ff0000')
  assert.equal(second.status, 0, second.stderr)
  assert.match(second.stdout, /Already initialized; nothing to change/)
  assert.equal(readFileSync(join(root, 'src/styles/umstack-theme.css'), 'utf8'), themeAfter)
  assert.equal(readFileSync(join(root, 'src/main.tsx'), 'utf8'), entryAfter)
})

test('supports CSS entry files and Web Components adapter detection', (t) => {
  const root = createApp(t, {
    'package.json': JSON.stringify({ name: 'css-app', dependencies: { '@umstack/vue': '^0.1.0', '@umstack/core': '^0.1.0' } }),
    'src/styles.css': 'body { margin: 0; }\n',
  })

  const result = runInit(root, '--write')
  assert.equal(result.status, 0, result.stderr)
  const css = readFileSync(join(root, 'src/styles.css'), 'utf8')
  assert.equal(css, "@import '@umstack/core/css';\n@import './styles/umstack-theme.css';\nbody { margin: 0; }\n")

  // Idempotent on second run
  const rerun = runInit(root, '--write')
  assert.equal(rerun.status, 0)
  assert.equal(readFileSync(join(root, 'src/styles.css'), 'utf8'), css)
})

test('rejects invalid accent colors and unknown adapters without writing files', (t) => {
  const root = createApp(t, { 'package.json': '{}' })
  const badAccent = runInit(root, '--write', '--accent', 'red; body{display:none}')
  assert.equal(badAccent.status, 1)
  assert.match(badAccent.stderr, /Invalid --accent color/)
  assert.equal(existsSync(join(root, 'styles/umstack-theme.css')), false)

  const badAdapter = runInit(root, '--write', '--adapter', 'jquery')
  assert.equal(badAdapter.status, 1)
  assert.match(badAdapter.stderr, /Unknown adapter: jquery/)
})
