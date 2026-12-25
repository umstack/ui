import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { collectWorkspaceCatalog } from '../component-catalog-source.mjs'
import { buildVsCodeSnippets, renderVsCodeSnippetsFile } from '../vscode-snippets.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

test('VS Code snippets cover every exported component and registered Web Component from source', () => {
  const catalog = collectWorkspaceCatalog()
  const snippets = buildVsCodeSnippets(catalog)

  for (const name of catalog.components) {
    const entry = snippets[`umstack: ${name}`]
    assert.ok(entry, `Missing JSX snippet for ${name}`)
    assert.ok(Array.isArray(entry.body) && entry.body.length > 0, `Empty body for ${name}`)
    assert.ok(entry.body.join('\n').includes(`<${name}`), `Snippet body for ${name} must render <${name}>`)
    assert.ok(entry.scope && entry.description, `Missing scope or description for ${name}`)
  }

  for (const tag of Object.keys(catalog.webTags)) {
    const entry = snippets[`umstack Web: <${tag}>`]
    assert.ok(entry, `Missing Web Component snippet for <${tag}>`)
    assert.ok(entry.body.join('\n').includes(`<${tag}`), `Web snippet must render <${tag}>`)
  }

  assert.ok(snippets['umstack CSS: Design token var()'])
  assert.ok(snippets['umstack CSS: Theme override block'])
  assert.ok(snippets['umstack: Import from @umstack/react'])
  assert.ok(snippets['umstack: Import from @umstack/remix'])
})

test('adding a new component to the catalog automatically produces snippets for it', () => {
  const base = collectWorkspaceCatalog()
  const synthetic = {
    ...base,
    components: [...base.components, 'QuantumSlider'],
    webTags: { ...base.webTags, 'um-quantum-slider': 'QuantumSlider' },
  }
  const snippets = buildVsCodeSnippets(synthetic)
  assert.ok(snippets['umstack: QuantumSlider'])
  assert.deepEqual(snippets['umstack: QuantumSlider'].prefix, ['um-quantum-slider', 'umQuantumSlider'])
  assert.ok(snippets['umstack Web: <um-quantum-slider>'])
})

test('committed .vscode/umstack.code-snippets matches live source and passes --check', () => {
  const actual = readFileSync(new URL('../../.vscode/umstack.code-snippets', import.meta.url), 'utf8')
  assert.equal(actual, renderVsCodeSnippetsFile())
  const output = execFileSync(process.execPath, ['scripts/generate-vscode-snippets.mjs', '--check'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.match(output, /match the component exports/)
})
