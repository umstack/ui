import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#migration')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
const { MIGRATION_GUIDES, filterMigrationMappings } = await import('../src/migration-model.ts')
const { renderMigrationPage } = await import('../src/views/migration.ts')

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
  setLocale('en')
})

test('every umstack target slug in HeroUI and React Aria migration guides exists in registry', () => {
  const known = new Set(registry.map(entry => entry.slug))
  for (const source of ['heroui', 'react-aria']) {
    const guide = MIGRATION_GUIDES[source]
    assert.ok(guide.componentMap.length >= 8)
    assert.ok(guide.propMap.length >= 5)
    assert.ok(guide.examples.length >= 2)
    for (const row of guide.componentMap) {
      for (const slug of row.umstackSlugs) {
        assert.ok(known.has(slug), `Unknown slug in ${source} migration map: ${slug}`)
      }
    }
  }
})

test('filterMigrationMappings matches source names, umstack slugs, and Ukrainian notes', () => {
  const racRows = MIGRATION_GUIDES['react-aria'].componentMap
  const combo = filterMigrationMappings(racRows, 'ComboBox', registry)
  assert.equal(combo.length, 1)
  assert.ok(combo[0].umstackSlugs.includes('autocomplete'))

  const ukHits = filterMigrationMappings(racRows, 'нативному', registry)
  assert.ok(ukHits.length >= 1)
})

test('migration page switches between HeroUI and React Aria via keyboard tabs, filters rows, and translates to Ukrainian', () => {
  renderMigrationPage(main, 'heroui')
  const tabs = [...main.querySelectorAll('[role="tab"]')]
  assert.equal(tabs.length, 2)
  assert.equal(tabs[0].getAttribute('aria-selected'), 'true')

  // Keyboard ArrowRight switches to React Aria Components
  tabs[0].focus()
  tabs[0].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  assert.equal(tabs[1].getAttribute('aria-selected'), 'true')
  assert.match(main.querySelector('.migration__summary').textContent, /React Aria Components/)

  // Filter table down to zero matches shows empty row
  const filter = main.querySelector('.migration__filter')
  filter.value = 'zzzz-not-a-component'
  filter.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.match(main.querySelector('.migration__empty').textContent, /zzzz-not-a-component/)

  // Ukrainian rendering
  setLocale('uk')
  renderMigrationPage(main, 'react-aria')
  assert.equal(main.querySelector('h1').textContent, 'Посібник із переходу')
  assert.match(main.querySelector('.migration__summary').textContent, /React Aria Components/)
})
