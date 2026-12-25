import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { collectWorkspaceCatalog } from '../../../scripts/component-catalog-source.mjs'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))

function createDir(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'umstack-report-snippets-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
  return root
}

function runCli(cwd, ...args) {
  const result = spawnSync(process.execPath, [executable, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 15_000,
  })
  assert.ifError(result.error)
  return result
}

test('report aggregates component, prop, and version usage across multiple apps including web and remix', (t) => {
  const workspace = createDir(t, {
    'app-web/package.json': JSON.stringify({
      name: 'portal-web',
      dependencies: { '@umstack/core': '^0.1.0', '@umstack/react': '^0.1.0' },
    }),
    'app-web/src/page.tsx': `import { Button as ActionBtn, Input } from '@umstack/react'
import * as Um from '@umstack/react'
export function Page() {
  return (
    <div>
      <ActionBtn variant="solid" color="primary" disabled>Save</ActionBtn>
      <Um.Button variant="light">Cancel</Um.Button>
      <Input label="Email" name="email" required />
    </div>
  )
}
`,
    'app-admin/package.json': JSON.stringify({
      name: 'portal-admin',
      dependencies: { '@umstack/core': '^0.2.0', '@umstack/web': '^0.2.0', '@umstack/remix': '^0.2.0' },
    }),
    'app-admin/index.html': '<um-button variant="bordered" color="danger">Delete</um-button>\n',
    'app-admin/src/nav.tsx': `import { Button } from '@umstack/remix'
export const Nav = () => <Button setup={{ variant: 'flat', color: 'primary' }}>Go</Button>
`,
  })

  const jsonRun = runCli(workspace, 'report', 'app-web', 'app-admin', '--json')
  assert.equal(jsonRun.status, 0, jsonRun.stderr)
  const report = JSON.parse(jsonRun.stdout)
  assert.equal(report.apps.length, 2)

  const button = report.components.find(c => c.name === 'Button')
  assert.ok(button, 'Button should be reported')
  assert.equal(button.total, 4)
  assert.deepEqual(button.apps, ['portal-admin', 'portal-web'])
  assert.equal(button.props.variant, 3)
  assert.equal(button.props['setup.variant'], 1)
  assert.equal(button.props.color, 2)

  const input = report.components.find(c => c.name === 'Input')
  assert.equal(input?.total, 1)
  assert.equal(input?.props.required, 1)

  // Detects version drift between portal-web (^0.1.0) and portal-admin (^0.2.0)
  assert.equal(report.versionDrift.length, 1)
  assert.equal(report.versionDrift[0].package, '@umstack/core')

  const mdRun = runCli(workspace, 'report', 'app-web', 'app-admin', '--markdown')
  assert.equal(mdRun.status, 0, mdRun.stderr)
  assert.match(mdRun.stdout, /# umstack Usage Report/)
  assert.match(mdRun.stdout, /\| `Button` \| 4 \|/)
  assert.match(mdRun.stdout, /## Version Drift/)

  const textRun = runCli(workspace, 'report', 'app-web')
  assert.equal(textRun.status, 0, textRun.stderr)
  assert.match(textRun.stdout, /portal-web/)
  assert.match(textRun.stdout, /Button/)
})

test('snippets previews by default, writes valid VS Code JSON covering all source components, and is idempotent', (t) => {
  const root = createDir(t, {})
  const preview = runCli(root, 'snippets')
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /Would create \.vscode\/umstack\.code-snippets/)
  assert.equal(existsSync(join(root, '.vscode/umstack.code-snippets')), false)

  const written = runCli(root, 'snippets', '--write')
  assert.equal(written.status, 0, written.stderr)
  const target = join(root, '.vscode/umstack.code-snippets')
  assert.equal(existsSync(target), true)

  const parsed = JSON.parse(readFileSync(target, 'utf8'))
  const catalog = collectWorkspaceCatalog()
  for (const name of catalog.components) {
    assert.ok(parsed[`umstack: ${name}`], `Missing VS Code snippet for component ${name}`)
  }
  for (const tag of Object.keys(catalog.webTags)) {
    assert.ok(parsed[`umstack Web: <${tag}>`], `Missing VS Code snippet for Web Component <${tag}>`)
  }

  const second = runCli(root, 'snippets', '--write')
  assert.equal(second.status, 0, second.stderr)
  assert.match(second.stdout, /already up to date/)
})
