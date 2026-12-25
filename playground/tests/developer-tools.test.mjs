import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#developer-tools')

const {
  developerToolGuides,
  developerToolSearchCategory,
  developerToolSearchEntries,
  developerToolUkDescriptions,
} = await import('../src/views/developer-tools-data.ts')
const { developerToolsLabel, renderDeveloperTools } = await import('../src/views/developer-tools.ts')
const { buildSearchIndex, searchComponents } = await import('../src/shell-search.ts')

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
  document.documentElement.lang = 'en'
})

test('developer tools data covers items 718-726 and 732 in English and Ukrainian with real command output', () => {
  const ids = developerToolGuides.map(g => g.id)
  assert.deepEqual(ids, ['doctor', 'init', 'lint', 'snippets', 'codemods', 'report', 'figma'])

  for (const guide of developerToolGuides) {
    assert.ok(guide.en.title && guide.en.summary && guide.en.details, `Missing EN text for ${guide.id}`)
    assert.ok(guide.uk.title && guide.uk.summary && guide.uk.details, `Missing UK text for ${guide.id}`)
    assert.ok(guide.commands.length > 0, `Missing commands for ${guide.id}`)
    assert.ok(guide.sampleOutput.trim().length > 20, `Missing real sample output for ${guide.id}`)
  }
})

test('renderDeveloperTools mounts all sections, marks active section, switches to Ukrainian, and copies commands', async () => {
  renderDeveloperTools(main, 'codemods')
  assert.equal(developerToolsLabel(), 'Developer tools')
  assert.equal(main.querySelectorAll('.dev-tools__section').length, 7)
  assert.equal(main.querySelector('#tool-codemods')?.getAttribute('data-active'), 'true')
  assert.equal(main.querySelector('#tool-doctor')?.getAttribute('data-active'), 'false')
  assert.equal(main.querySelector('a[href="#developer-tools/codemods"]')?.getAttribute('aria-current'), 'location')
  assert.match(main.textContent ?? '', /CircularProgress/)
  assert.match(main.textContent ?? '', /react-aria-components/)

  let copied = ''
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async text => { copied = text } },
  })
  const firstCopy = main.querySelector('.dev-tools__copy')
  firstCopy.click()
  await Promise.resolve()
  assert.match(copied, /@umstack\/cli doctor/)
  assert.equal(firstCopy.textContent, 'Copied')

  document.documentElement.lang = 'uk'
  renderDeveloperTools(main)
  assert.equal(developerToolsLabel(), 'Інструменти розробника')
  assert.match(main.querySelector('h1')?.textContent ?? '', /Інструменти розробника/)
  assert.match(main.textContent ?? '', /Сніпети VS Code/)
  assert.match(main.textContent ?? '', /Звіт використання/)
})

test('developer tools guides are searchable in both English and Ukrainian', () => {
  const index = buildSearchIndex(
    developerToolSearchEntries,
    developerToolUkDescriptions,
    { [developerToolSearchCategory.en]: developerToolSearchCategory.uk },
  )

  for (const [query, expectedSlug] of [
    ['doctor', 'developer-tools/doctor'],
    ['init', 'developer-tools/init'],
    ['oxlint', 'developer-tools/lint'],
    ['snippets', 'developer-tools/snippets'],
    ['heroui', 'developer-tools/codemods'],
    ['report', 'developer-tools/report'],
    ['figma', 'developer-tools/figma'],
    ['сніпети', 'developer-tools/snippets'],
    ['кодемоди', 'developer-tools/codemods'],
    ['звіт', 'developer-tools/report'],
  ]) {
    const matches = searchComponents(index, query)
    assert.ok(
      matches.some(m => m.entry.slug === expectedSlug),
      `Expected search "${query}" to find ${expectedSlug}, got: ${matches.map(m => m.entry.slug).join(', ')}`,
    )
  }
})
