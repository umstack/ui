import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import './support/source-modules.mjs'

const { registry } = await import('../src/registry.ts')
const {
  filterChanges,
  groupChangesByComponent,
  parseChangelogMarkdown,
  parseChangeset,
} = await import('../src/changelog-model.ts')

test('parseChangeset extracts bump, breaking flag, packages, and component slugs automatically', () => {
  const sample = `---
"@umstack/core": minor
"@umstack/react": minor
---

**Breaking:** Rename \`ScrollShadow\` prop and fix \`Tabs\` and \`Pagination\` RTL arrows.`
  const parsed = parseChangeset('rtl-update.md', sample, registry)
  assert.ok(parsed)
  assert.equal(parsed.release, 'unreleased')
  assert.equal(parsed.bump, 'minor')
  assert.equal(parsed.breaking, true)
  assert.deepEqual(parsed.packages, ['@umstack/core', '@umstack/react'])
  assert.ok(parsed.componentSlugs.includes('scroll-area'))
  assert.ok(parsed.componentSlugs.includes('tabs'))
  assert.ok(parsed.componentSlugs.includes('pagination'))

  assert.equal(parseChangeset('README.md', '# Readme', registry), null)
})

test('parseChangeset picks up a newly registered component without extra configuration', () => {
  const extended = [...registry, { slug: 'rating-stars', name: 'RatingStars', category: 'Forms' }]
  const parsed = parseChangeset(
    'rating-stars.md',
    '---\n"@umstack/core": minor\n---\n\nAdd RatingStars field with keyboard arrow support.',
    extended,
  )
  assert.ok(parsed)
  assert.deepEqual(parsed.componentSlugs, ['rating-stars'])
})

test('parses real repository .changeset/*.md and CHANGELOG.md and groups by component', () => {
  const changesetDir = new URL('../../.changeset/', import.meta.url)
  const files = readdirSync(changesetDir).filter(file => file.endsWith('.md') && file !== 'README.md')
  assert.ok(files.length >= 5)

  const records = []
  for (const file of files) {
    const raw = readFileSync(new URL(file, changesetDir), 'utf8')
    const parsed = parseChangeset(file, raw, registry)
    if (parsed) records.push(parsed)
  }

  const changelogRaw = readFileSync(new URL('../../CHANGELOG.md', import.meta.url), 'utf8')
  const released = parseChangelogMarkdown(changelogRaw, registry)
  assert.ok(released.some(item => item.release === '0.1.0'))

  const all = [...records, ...released]
  const grouped = groupChangesByComponent(all, registry)
  assert.ok(grouped.components.some(group => group.slug === 'carousel'))
  assert.ok(grouped.components.some(group => group.slug === 'kanban'))
  assert.ok(grouped.workspace.length >= 1)

  const onlyCarousel = filterChanges(all, { slug: 'carousel' })
  assert.ok(onlyCarousel.length >= 1)
  assert.ok(onlyCarousel.every(item => item.componentSlugs.includes('carousel')))

  const onlyReleased = filterChanges(all, { release: '0.1.0' })
  assert.ok(onlyReleased.length >= 1)
  assert.ok(onlyReleased.every(item => item.release === '0.1.0'))
})
