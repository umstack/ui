import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseSource } from '../../packages/cli/src/syntax.ts'
import { collectWorkspaceCatalog } from '../component-catalog-source.mjs'
import {
  buildCodeConnectManifest,
  buildFigmaConfig,
  isValidFigmaNodeUrl,
  renderCodeConnectFile,
  validateComponentUrls,
} from '../figma-code-connect.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

test('validates Figma component node URLs strictly', () => {
  assert.equal(isValidFigmaNodeUrl('https://www.figma.com/design/AbC123XyZ/umstack?node-id=12-34'), true)
  assert.equal(isValidFigmaNodeUrl('https://figma.com/file/AbC123/Design-System?t=abc&node-id=1%3A2'), true)
  assert.equal(isValidFigmaNodeUrl('https://www.figma.com/design/AbC123/umstack'), false)
  assert.equal(isValidFigmaNodeUrl('https://example.com/design/AbC123?node-id=1-2'), false)
  assert.equal(isValidFigmaNodeUrl('javascript:alert(1)'), false)

  assert.deepEqual(validateComponentUrls({ fileKey: null, components: { Button: null, Input: 'https://www.figma.com/design/abc/umstack?node-id=1-2' } }), [])
  const bad = validateComponentUrls({ fileKey: null, components: { Button: 'https://example.com/bad' } })
  assert.equal(bad.length, 1)
  assert.match(bad[0], /Invalid Figma component URL for Button/)
})

test('Code Connect manifest covers 100% of React exports and picks up new components automatically', () => {
  const catalog = collectWorkspaceCatalog()
  const manifest = buildCodeConnectManifest(catalog, {
    fileKey: 'FILE123',
    components: { Button: 'https://www.figma.com/design/FILE123/umstack?node-id=10-20' },
  })
  assert.equal(manifest.totalComponents, catalog.adapters.react.length)
  assert.equal(manifest.linkedComponents, 1)
  assert.equal(manifest.unlinkedComponents, catalog.adapters.react.length - 1)

  const button = manifest.components.find(c => c.component === 'Button')
  assert.equal(button?.status, 'linked')
  assert.equal(button?.webTag, 'um-button')
  assert.ok(button?.props.variant && button?.props.color && button?.props.size)

  const synthetic = { ...catalog, adapters: { ...catalog.adapters, react: [...catalog.adapters.react, 'FutureWidget'] } }
  const extended = buildCodeConnectManifest(synthetic, { components: {} })
  assert.ok(extended.components.some(c => c.component === 'FutureWidget' && c.slug === 'future-widget'))

  const config = buildFigmaConfig({ fileKey: 'FILE123' })
  assert.equal(config.codeConnect.documentUrlSubstitutions['<FIGMA_FILE_KEY>'], 'FILE123')
})

test('every generated .figma.tsx file parses as valid TypeScript JSX', (t) => {
  const outDir = mkdtempSync(join(tmpdir(), 'umstack-figma-connect-'))
  t.after(() => rmSync(outDir, { recursive: true, force: true }))

  execFileSync(process.execPath, ['scripts/export-figma-connect.mjs', '--emit-all', outDir], {
    cwd: root,
    encoding: 'utf8',
  })

  const files = readdirSync(outDir).filter(name => name.endsWith('.figma.tsx'))
  const catalog = collectWorkspaceCatalog()
  assert.equal(files.length, catalog.adapters.react.length)

  for (const name of files) {
    const source = readFileSync(join(outDir, name), 'utf8')
    const parsed = parseSource(name, source)
    assert.equal(parsed.ok, true, `Failed to parse generated ${name}: ${parsed.ok ? '' : parsed.message}`)
    assert.match(source, /figma\.connect\(/)
  }

  // Spot check rich prop bindings on Button
  const buttonFile = renderCodeConnectFile({
    component: 'Button',
    slug: 'button',
    importPath: '@umstack/react',
    figmaUrl: 'https://www.figma.com/design/KEY/umstack?node-id=1-2',
    props: buildCodeConnectManifest().components.find(c => c.component === 'Button').props,
  })
  assert.match(buttonFile, /figma\.enum\("Variant"/)
  assert.match(buttonFile, /figma\.boolean\("Disabled"/)
})

test('committed Figma Code Connect files pass --check', () => {
  const output = execFileSync(process.execPath, ['scripts/export-figma-connect.mjs', '--check'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.match(output, /Figma Code Connect files match source/)
})
