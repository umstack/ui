import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'

function moduleUrl(file) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  return `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source)).replaceAll("'", '%27')}`
}

const { registry, categories } = await import(moduleUrl('../src/registry.ts'))
const { catalogUk } = await import(moduleUrl('../src/catalog-uk.ts'))
const { categories: categoryNamesUk } = (await import(moduleUrl('../src/ui-locales/uk.ts'))).uiLocale
const { buildSearchIndex, searchComponents } = await import(moduleUrl('../src/shell-search.ts'))
const previewsSource = readFileSync(new URL('../src/previews.ts', import.meta.url), 'utf8')

const expectedSlugs = [
  'nextjs-guide',
  'nuxt-module',
  'sveltekit-guide',
  'angular-ng-add',
  'aspnet-razor-guide',
  'astro-guide',
  'cdn-standalone',
  'tanstack-form-recipe',
  'angular-signal-forms-recipe',
  'html-form-participation',
]

test('all 10 framework integration items are registered in the Frameworks category with live previews', () => {
  assert.ok(categories.includes('Frameworks'))
  assert.equal(categoryNamesUk.Frameworks, 'Фреймворки')

  for (const slug of expectedSlugs) {
    const entry = registry.find((item) => item.slug === slug)
    assert.ok(entry, `Missing registry entry for ${slug}`)
    assert.equal(entry.category, 'Frameworks')
    assert.ok(entry.props && entry.props.length > 0, `Expected props table for ${slug}`)
    assert.ok(entry.example && entry.example.trim().length > 0, `Expected code example for ${slug}`)
    assert.ok(previewsSource.includes(`'${slug}':`), `Missing live preview registration in previews.ts for ${slug}`)
  }
})

test('framework guides are discoverable by English and Ukrainian search queries', () => {
  const index = buildSearchIndex(registry, catalogUk, categoryNamesUk)

  const queries = [
    ['nextjs', 'nextjs-guide'],
    ['nuxt', 'nuxt-module'],
    ['sveltekit', 'sveltekit-guide'],
    ['ng add', 'angular-ng-add'],
    ['razor', 'aspnet-razor-guide'],
    ['astro', 'astro-guide'],
    ['cdn', 'cdn-standalone'],
    ['tanstack', 'tanstack-form-recipe'],
    ['signal forms', 'angular-signal-forms-recipe'],
    ['formdata', 'html-form-participation'],
    ['Фреймворки', 'nextjs-guide'],
  ]

  for (const [query, expectedSlug] of queries) {
    const matches = searchComponents(index, query)
    assert.ok(
      matches.some((match) => match.entry.slug === expectedSlug),
      `Expected search query "${query}" to find "${expectedSlug}"`,
    )
  }
})
