import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  checkNoExampleDepsInPublishedPackages,
  discoverRegisteredWebTags,
  extractUmstackImports,
  extractUmTags,
  runExamplesCheck,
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

  it('verifies and builds every example under examples/', async () => {
    const { results, failures } = await runExamplesCheck()
    assert.deepEqual(failures, [])
    const names = results.map(item => item.name).sort()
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
