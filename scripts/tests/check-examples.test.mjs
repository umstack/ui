import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { usePackedPackages } from '../build-examples.mjs'
import {
  checkExamples,
  checkNoExampleDepsInPublishedPackages,
  checkSource,
  discoverRegisteredWebTags,
  extractUmstackImports,
  extractUmTags,
} from '../check-examples.mjs'

describe('scripts/check-examples.mjs', () => {
  it('ensures no published workspace package depends on example-only frameworks or form libraries', async () => {
    const violations = await checkNoExampleDepsInPublishedPackages()
    assert.deepEqual(violations, [])
  })

  it('extracts @umstack/* imports, Nuxt module references, and <um-*> tags accurately', () => {
    const imports = extractUmstackImports(`
      import '@umstack/core/css'
      import { Button } from '@umstack/react/button'
      export default defineNuxtConfig({ modules: ['@umstack/vue/nuxt'] })
    `)
    assert.deepEqual(imports.sort(), ['@umstack/core/css', '@umstack/react/button', '@umstack/vue/nuxt'])

    const tags = extractUmTags('<um-card><um-input name="a"></um-input><um-button type="submit">Go</um-button></um-card>')
    assert.deepEqual(tags.sort(), ['um-button', 'um-card', 'um-input'])

    const registered = discoverRegisteredWebTags()
    assert.ok(registered.has('um-input'))
    assert.ok(registered.has('um-select'))
  })

  it('reports an import and a tag that do not exist', () => {
    const context = { specifiers: new Map([['@umstack/web/alert', import.meta.filename]]), webTags: new Set(['um-alert']) }
    const source = `<um-alert></um-alert><um-alarm></um-alarm>
      <script>import '@umstack/web/alert'; import '@umstack/web/alarm'</script>`
    assert.deepEqual(checkSource('page.astro', source, context), [
      'page.astro: "@umstack/web/alarm" is not a public import',
      'page.astro: <um-alarm> is not registered in @umstack/web',
    ])
  })

  it('finds no problem in examples/, and a real build recipe for each framework', async () => {
    const { names, problems } = await checkExamples()
    assert.deepEqual(problems, [])
    assert.deepEqual(names, [
      'angular-signal-forms',
      'aspnet-razor',
      'astro',
      'cdn-html',
      'nextjs',
      'nuxt',
      'sveltekit',
      'tanstack-form',
    ])
  })
})

describe('scripts/build-examples.mjs', () => {
  it('installs the packed local packages instead of the published ones', () => {
    const manifest = { name: 'example', dependencies: { '@umstack/react': 'file:../../packages/react', react: '^19.3.1' } }
    const tarballs = new Map([['@umstack/react', '/tmp/umstack-react.tgz']])
    assert.deepEqual(usePackedPackages(manifest, tarballs).dependencies, { '@umstack/react': 'file:/tmp/umstack-react.tgz', react: '^19.3.1' })
    assert.throws(() => usePackedPackages(manifest, new Map()), /@umstack\/react/)
  })
})
