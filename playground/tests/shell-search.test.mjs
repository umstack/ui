import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'

function moduleUrl(file) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8')
  return `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`
}

const search = await import(moduleUrl('../src/shell-search.ts'))
const { categories, registry } = await import(moduleUrl('../src/registry.ts'))
const { catalogUk } = await import(moduleUrl('../src/catalog-uk.ts'))
const { categories: categoryNamesUk } = (await import(moduleUrl('../src/ui-locales/uk.ts'))).uiLocale

const fullIndex = search.buildSearchIndex(registry, catalogUk, categoryNamesUk)

test('every registry category has a Ukrainian search mapping', () => {
  for (const category of categories) {
    assert.ok(categoryNamesUk[category]?.trim(), `Missing Ukrainian search mapping for category: ${category}`)
  }
})

test('empty query returns all catalog entries in original order', () => {
  const results = search.searchComponents(fullIndex, '   ')
  assert.equal(results.length, registry.length)
  assert.deepEqual(
    results.slice(0, 5).map((item) => item.entry.slug),
    registry.slice(0, 5).map((entry) => entry.slug),
  )
})

test('ranks exact name and slug matches above prefix, word-boundary, category, and description matches', () => {
  const fixture = search.buildSearchIndex([
    { name: 'SearchField', slug: 'search-field', category: 'Forms', description: 'Includes a button trigger.', status: 'stable' },
    { name: 'IconButton', slug: 'icon-button', category: 'Actions', description: 'Compact action button.', status: 'stable' },
    { name: 'ButtonGroup', slug: 'button-group', category: 'Actions', description: 'Groups related buttons.', status: 'stable' },
    { name: 'Button', slug: 'button', category: 'Actions', description: 'Trigger an action.', status: 'stable' },
  ])

  const results = search.searchComponents(fixture, 'button')
  assert.deepEqual(
    results.map((item) => item.entry.slug),
    ['button', 'button-group', 'icon-button', 'search-field'],
  )
})

test('matches component name, slug, and category in both English and Ukrainian', () => {
  const bySlug = search.searchComponents(fullIndex, 'input-otp')
  assert.equal(bySlug[0]?.entry.slug, 'input-otp')

  const byWord = search.searchComponents(fullIndex, 'otp')
  assert.equal(byWord[0]?.entry.slug, 'input-otp')

  const byCategoryEn = search.searchComponents(fullIndex, 'Overlay')
  assert.ok(byCategoryEn.some((item) => item.entry.slug === 'modal'))
  assert.ok(byCategoryEn.some((item) => item.entry.slug === 'drawer'))

  const byCategoryUk = search.searchComponents(fullIndex, 'Накладки')
  assert.ok(byCategoryUk.some((item) => item.entry.slug === 'modal'))
  assert.ok(byCategoryUk.some((item) => item.entry.slug === 'popover'))

  const byFormsUk = search.searchComponents(fullIndex, 'форми')
  assert.ok(byFormsUk.some((item) => item.entry.slug === 'input'))
  assert.ok(byFormsUk.some((item) => item.entry.slug === 'select'))
})

test('supports multi-token queries across bilingual category and component names', () => {
  const results = search.searchComponents(fullIndex, 'форми checkbox')
  assert.ok(results.length >= 1)
  assert.ok(results.some((item) => item.entry.slug === 'checkbox'))
  assert.ok(results.every((item) => item.entry.category === 'Forms'))

  const noMatch = search.searchComponents(fullIndex, 'накладки button-xyz-none')
  assert.equal(noMatch.length, 0)
})

test('suggests close matches for misspelled unknown slugs', () => {
  const buttonSuggestions = search.suggestSimilarComponents(fullIndex, 'buton', 4)
  assert.equal(buttonSuggestions[0]?.slug, 'button')

  const modalSuggestions = search.suggestSimilarComponents(fullIndex, 'modla', 4)
  assert.equal(modalSuggestions[0]?.slug, 'modal')

  const dateSuggestions = search.suggestSimilarComponents(fullIndex, 'date-pickr', 4)
  assert.ok(dateSuggestions.some((entry) => entry.slug === 'date-picker'))

  const none = search.suggestSimilarComponents(fullIndex, 'zzzzqqqqxxxx9999', 4)
  assert.equal(none.length, 0)
})

test('finds words of every language with or without accents and Arabic vowel signs', () => {
  const cases = [
    ['Übung ist groß', 'ubung ist gross'],
    ['Łódź', 'lodz'],
    ['Données à venir', 'donnees a venir'],
    ['Selección', 'SELECCION'],
    ['الأزرار', 'الازرار'],
    ['لوحة', 'لوحه'],
    ['مسؤول ٱلنص', 'مسوول النص'],
    ['قَائِمَة', 'قائمة'],
  ]
  for (const [text, query] of cases) {
    assert.equal(search.normalizeSearchText(text), search.normalizeSearchText(query))
  }
})

test('the category names of the chosen language find their components', async () => {
  for (const [code, query] of [['fr', 'donnees'], ['es', 'navegacion'], ['ar', 'النماذج'], ['ar', 'الاجراءات']]) {
    const { categories: names } = (await import(moduleUrl(`../src/ui-locales/${code}.ts`))).uiLocale
    const index = search.buildSearchIndex(registry, {}, names)
    const found = search.searchComponents(index, query)
    assert.ok(found.length > 0, `${code}: ${query}. Names: ${Object.values(names).join(', ')}`)
    assert.ok(search.normalizeSearchText(names[found[0].entry.category]).includes(search.normalizeSearchText(query)))
  }
})
