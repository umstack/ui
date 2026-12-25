import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { buildPropsManifest, extractStringLiterals, FRAMEWORK_IDS, serializePropsManifest } from '../props-manifest.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const generator = resolve(root, 'scripts/generate-props-manifest.mjs')
const manifestPath = resolve(root, 'docs/props-manifest.json')

test('docs/props-manifest.json matches generated output and --check detects staleness', async () => {
  const ok = spawnSync(process.execPath, [generator, '--check'], { cwd: root, encoding: 'utf8' })
  assert.equal(ok.status, 0, ok.stderr || ok.stdout)

  const dir = await mkdtemp(join(tmpdir(), 'umstack-props-manifest-'))
  try {
    const staleFile = join(dir, 'props-manifest.json')
    await writeFile(staleFile, '{"stale":true}\n', 'utf8')
    const stale = spawnSync(process.execPath, [generator, '--check', '--out', staleFile], { cwd: root, encoding: 'utf8' })
    assert.equal(stale.status, 1)
    assert.match(stale.stderr, /out of date/)

    const missing = spawnSync(process.execPath, [generator, '--check', '--out', join(dir, 'missing.json')], { cwd: root, encoding: 'utf8' })
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /Missing props manifest/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('manifest covers every exported component across all seven frameworks with resolved types', async () => {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(manifest.stats.frameworkCount, 7)
  assert.ok(manifest.stats.componentCount >= 100)
  assert.ok(manifest.stats.propCount >= 5000)
  assert.deepEqual(Object.keys(manifest.frameworks), FRAMEWORK_IDS)
  assert.ok(Array.isArray(manifest.types.ButtonVariant))
  assert.ok(manifest.types.ButtonVariant.includes('solid'))

  const bySlug = new Map(manifest.components.map(c => [c.slug, c]))
  for (const comp of manifest.components) {
    assert.deepEqual(Object.keys(comp.frameworks).sort(), [...FRAMEWORK_IDS].sort(), comp.slug)
  }

  // React Button: union values resolved + default value extracted
  const reactButton = bySlug.get('button').frameworks.react
  const variant = reactButton.props.find(p => p.name === 'variant')
  assert.ok(variant)
  assert.deepEqual(variant.values, manifest.types.ButtonVariant)
  const typeProp = reactButton.props.find(p => p.name === 'type')
  assert.equal(typeProp.defaultValue, "'button'")
  assert.deepEqual(typeProp.values, ['button', 'submit', 'reset'])

  // Remix Button: distinguishes setup-only vs render props
  const remixButton = bySlug.get('button').frameworks.remix
  assert.equal(remixButton.props.find(p => p.name === 'variant')?.stage, 'setup')
  assert.equal(remixButton.props.find(p => p.name === 'color')?.stage, 'setup')
  assert.equal(remixButton.props.find(p => p.name === 'disabled')?.stage, 'render')

  // Remix Modal: props present in both ModalSetup and ModalProps are marked `both`
  const remixModal = bySlug.get('modal').frameworks.remix
  assert.equal(remixModal.props.find(p => p.name === 'backdrop')?.stage, 'both')

  // Vue Input & Modal: defineModel marks bindable + update:* event
  const vueInput = bySlug.get('input').frameworks.vue
  assert.equal(vueInput.props.find(p => p.name === 'modelValue')?.bindable, true)
  assert.ok(vueInput.events.includes('update:modelValue'))
  const vueModal = bySlug.get('modal').frameworks.vue
  assert.equal(vueModal.props.find(p => p.name === 'open')?.bindable, true)
  assert.ok(vueModal.events.includes('update:open'))

  // Svelte Input & Modal: $bindable detection
  const svelteInput = bySlug.get('input').frameworks.svelte
  assert.equal(svelteInput.props.find(p => p.name === 'value')?.bindable, true)
  const svelteModal = bySlug.get('modal').frameworks.svelte
  assert.equal(svelteModal.props.find(p => p.name === 'open')?.bindable, true)

  // Angular selectors, aliases, and model signals
  const ngButton = bySlug.get('button').frameworks.angular
  assert.equal(ngButton.tagName, 'um-btn')
  assert.ok(ngButton.props.some(p => p.name === 'aria-label'))
  const ngModal = bySlug.get('modal').frameworks.angular
  assert.equal(ngModal.tagName, 'um-mdl')
  assert.equal(ngModal.props.find(p => p.name === 'open')?.bindable, true)
  assert.ok(ngModal.events.includes('openChange'))
  const ngTimeline = bySlug.get('timeline').frameworks.angular
  assert.equal(ngTimeline.tagName, 'ol[um-timeline]')

  // Web inherited observedAttributes & custom events
  const webModal = bySlug.get('modal').frameworks.web
  assert.equal(webModal.tagName, 'um-modal')
  assert.ok(webModal.props.some(p => p.name === 'backdrop'))
  assert.ok(webModal.events.includes('um-open-change'))
  const webMulti = bySlug.get('multi-autocomplete').frameworks.web
  assert.equal(webMulti.tagName, 'um-multi-autocomplete')
  assert.ok(webMulti.props.some(p => p.name === 'clearable'))
})

test('extractStringLiterals handles unions cleanly and rejects non-literal types', () => {
  assert.deepEqual(extractStringLiterals("'sm' | 'md' | 'lg'"), ['sm', 'md', 'lg'])
  assert.deepEqual(extractStringLiterals("| 'a' | 'b' | undefined"), ['a', 'b'])
  assert.equal(extractStringLiterals("'a' | number"), undefined)
  assert.equal(extractStringLiterals('string'), undefined)
})

test('buildPropsManifest output is deterministic and round-trips through JSON', async () => {
  const manifest = await buildPropsManifest(root)
  const text = serializePropsManifest(manifest)
  const parsed = JSON.parse(text)
  assert.deepEqual(parsed.stats, manifest.stats)
  assert.equal(text, await readFile(manifestPath, 'utf8'))
})
