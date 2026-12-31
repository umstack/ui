import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { renderChangelogSection } from '../../scripts/release-notes.mjs'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>')

const { registry } = await import('../src/registry.ts')
const {
  filterChanges,
  groupChangesByComponent,
  parseChangelogMarkdown,
  parseChangeset,
} = await import('../src/changelog-model.ts')
const { getAllChanges } = await import('../src/changelog-loader.ts')
const { renderChangelog } = await import('../src/views/changelog.ts')
const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')

const main = document.querySelector('main')
afterEach(async () => {
  main.replaceChildren()
  await setLocale('en')
})

test('parseChangeset extracts bump, breaking flag, packages, and component slugs automatically', () => {
  const sample = `---
"@umstack/core": minor
"@umstack/react": minor
---

**Breaking:** Rename \`ScrollShadow\` prop and fix \`Tabs\` and \`Pagination\` RTL arrows.`
  const parsed = parseChangeset('a', sample, registry)
  assert.ok(parsed)
  assert.equal(parsed.release, 'unreleased')
  assert.equal(parsed.bump, 'minor')
  assert.equal(parsed.breaking, true)
  assert.deepEqual(parsed.packages, ['@umstack/core', '@umstack/react'])
  assert.ok(parsed.componentSlugs.includes('scroll-area'))
  assert.ok(parsed.componentSlugs.includes('tabs'))
  assert.ok(parsed.componentSlugs.includes('pagination'))

  // An empty changeset records a change that users do not notice.
  assert.equal(parseChangeset('b', '---\n---\n', registry), null)
})

test('parseChangeset picks up a newly registered component without extra configuration', () => {
  const extended = [...registry, { slug: 'rating-stars', name: 'RatingStars', category: 'Forms' }]
  const parsed = parseChangeset(
    'a',
    '---\n"@umstack/core": minor\n---\n\nAdd RatingStars field with keyboard arrow support.',
    extended,
  )
  assert.ok(parsed)
  assert.deepEqual(parsed.componentSlugs, ['rating-stars'])
})

test('a note keeps its kind, packages, paragraphs and components after a release', () => {
  const names = ['@umstack/core', '@umstack/web', '@umstack/cli']
  const release = (type, packages) => packages.map(name => ({ name: `@umstack/${name}`, type }))
  const section = renderChangelogSection('0.2.0', [
    { summary: 'Rename `Tabs` keys.\n\nSecond paragraph:\n\n- `Pagination` too', releases: release('major', ['core', 'web']) },
    { summary: 'Add `Carousel`.', releases: release('minor', ['core', 'web', 'cli']) },
    { summary: '**Breaking:** Drop `Kanban` colours.', releases: release('minor', ['web']) },
    { summary: 'Fix `toggle` templates.', releases: release('patch', ['cli']) },
  ], names)
  const records = parseChangelogMarkdown(`# Changelog\n\n${section}\n\n## 0.1.0\n\n- **core:** \`Drawer\` with a\n  wrapped line.\n`, registry)

  assert.deepEqual(records.map(({ release, bump, breaking, packages, componentSlugs }) => ({ release, bump, breaking, packages, componentSlugs })), [
    { release: '0.2.0', bump: 'major', breaking: true, packages: ['@umstack/core', '@umstack/web'], componentSlugs: ['tabs', 'pagination'] },
    { release: '0.2.0', bump: 'minor', breaking: false, packages: ['all packages'], componentSlugs: ['carousel'] },
    { release: '0.2.0', bump: 'minor', breaking: true, packages: ['@umstack/web'], componentSlugs: ['kanban'] },
    // A template of the CLI is not the Toggle component.
    { release: '0.2.0', bump: 'patch', breaking: false, packages: ['@umstack/cli'], componentSlugs: [] },
    { release: '0.1.0', bump: 'none', breaking: false, packages: ['@umstack/core'], componentSlugs: ['drawer'] },
  ])
  assert.match(records[0].summary, /Rename `Tabs` keys\. Second paragraph: - `Pagination` too/)
  assert.equal(records.at(-1).summary, '`Drawer` with a wrapped line.')
})

// Holds before a release, when the notes are pending, and after it, when they are in the changelog.
test('the notes of this repository name their components', () => {
  const changes = getAllChanges()
  assert.ok(changes.some(item => item.release === '0.1.0'))
  const grouped = groupChangesByComponent(changes, registry)
  for (const slug of ['carousel', 'kanban', 'tree-select']) assert.ok(grouped.components.some(group => group.slug === slug), slug)
  assert.ok(grouped.workspace.length >= 1)
  const onlyCarousel = filterChanges(changes, { slug: 'carousel' })
  assert.ok(onlyCarousel.length >= 1 && onlyCarousel.every(item => item.componentSlugs.includes('carousel')))
})

test('the page filters by component and shows no file names in either language', async () => {
  for (const [locale, title, empty] of [['en', 'Changes by component', 'No changes'], ['uk', 'Зміни в компонентах', 'змін немає']]) {
    await setLocale(locale)
    renderChangelog(main, 'carousel')
    assert.equal(main.querySelector('h1').textContent, title)
    assert.deepEqual([...main.querySelectorAll('.changelog__group-title')].map(node => node.textContent), ['Carousel'])
    assert.ok([...main.querySelectorAll('.changelog__summary code')].some(node => node.textContent === 'Carousel'))
    assert.doesNotMatch(main.textContent, /\.changeset|\.md|\*\*|`/)

    const search = main.querySelector('#changelog-search')
    search.value = 'zzzz'
    search.dispatchEvent(new window.Event('input', { bubbles: true }))
    assert.match(main.querySelector('.changelog__empty').textContent, new RegExp(empty))
    assert.match(main.querySelector('[role="status"]').textContent, /0/)
  }
})
