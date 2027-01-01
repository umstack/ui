import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/')

const search = await import('../src/shell-search.ts')
const { categories, registry } = await import('../src/registry.ts')
const { uiLocale: { categories: categoryNamesUk } } = await import('../src/ui-locales/uk.ts')
const { catalogUk } = await import('../src/catalog-uk.ts')
const { createPreviewManager, hasPreview } = await import('../src/previews.ts')
const { renderHome } = await import('../src/views/home.ts')

const fullIndex = search.buildSearchIndex(registry, catalogUk, categoryNamesUk)

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function flushMicrotasks() {
  for (let i = 0; i < 8; i++) await Promise.resolve()
}

afterEach(() => {
  document.querySelector('main')?.replaceChildren()
})

test('searchComponents normalizes and splits the query once per search regardless of index size', () => {
  const originalNormalize = String.prototype.normalize
  const originalSplit = String.prototype.split
  let normalizeCalls = 0
  let splitCalls = 0

  String.prototype.normalize = function (...args) {
    normalizeCalls++
    return originalNormalize.apply(this, args)
  }
  String.prototype.split = function (...args) {
    splitCalls++
    return originalSplit.apply(this, args)
  }

  let results
  try {
    results = search.searchComponents(fullIndex, '  Форми   checkbox  ')
  } finally {
    String.prototype.normalize = originalNormalize
    String.prototype.split = originalSplit
  }

  assert.equal(normalizeCalls, 1)
  assert.equal(splitCalls, 1)
  assert.ok(results.some((item) => item.entry.slug === 'checkbox'))

  // Direct scoreSearchItem callers still receive identical scores.
  for (const match of results) {
    const item = fullIndex.find((entry) => entry.entry.slug === match.entry.slug)
    assert.equal(search.scoreSearchItem(item, '  Форми   checkbox  '), match.score)
  }
})

test('suggestSimilarComponents prunes edit-distance DP via length lower bound while preserving suggestions', () => {
  // Build an index of short slugs and query a very long unrelated string so every length diff > threshold.
  const shortEntries = Array.from({ length: 60 }, (_, i) => ({
    name: `Item${i}`,
    slug: `i${i}`,
    category: 'Actions',
    description: 'Short entry',
    status: 'stable',
  }))
  const shortIndex = search.buildSearchIndex(shortEntries)

  const originalMin = Math.min
  let minCalls = 0
  Math.min = (...args) => {
    minCalls++
    return originalMin(...args)
  }

  let emptySuggestions
  try {
    emptySuggestions = search.suggestSimilarComponents(shortIndex, 'zzzzzzzzzzzzzzzzzzzzzzzz', 4)
  } finally {
    Math.min = originalMin
  }

  assert.deepEqual(emptySuggestions, [])
  // Only 1 Math.min per item for maxLen computation (60 total) — zero inner DP Math.min calls!
  assert.equal(minCalls, shortEntries.length)

  // Real typo and token-hit suggestions remain accurate on the full catalog.
  assert.equal(search.suggestSimilarComponents(fullIndex, 'buton', 4)[0]?.slug, 'button')
  assert.equal(search.suggestSimilarComponents(fullIndex, 'modla', 4)[0]?.slug, 'modal')
  assert.ok(search.suggestSimilarComponents(fullIndex, 'date-pickr', 4).some((entry) => entry.slug === 'date-picker'))
  assert.ok(
    search.suggestSimilarComponents(fullIndex, 'super-long-prefix-accordion-unknown', 4).some((entry) => entry.slug === 'accordion'),
  )
})

test('suggestSimilarComponents reuses and grows Int32Array scratch buffers across varying string lengths without stale cells', () => {
  const longSlugA = `${'very-long-component-name-'.repeat(4)}alpha`
  const longSlugB = `${'very-long-component-name-'.repeat(4)}beta`
  const variedIndex = search.buildSearchIndex([
    { name: 'Long Alpha', slug: longSlugA, category: 'Actions', description: 'Long slug A', status: 'stable' },
    { name: 'Long Beta', slug: longSlugB, category: 'Actions', description: 'Long slug B', status: 'stable' },
    { name: 'Button', slug: 'button', category: 'Actions', description: 'Short slug', status: 'stable' },
    { name: 'Modal', slug: 'modal', category: 'Overlays', description: 'Short slug', status: 'stable' },
    { name: 'Tabs', slug: 'tabs', category: 'Navigation', description: 'Short slug', status: 'stable' },
  ])

  // Start with a short typo (fits inside initial 64-element Int32Array buffer).
  assert.equal(search.suggestSimilarComponents(variedIndex, 'buton', 3)[0]?.slug, 'button')

  // Trigger buffer growth (> 64 chars, > 128 chars) with a long query near longSlugA.
  const longTypo = `${'very-long-component-name-'.repeat(4)}alpa`
  const longResults = search.suggestSimilarComponents(variedIndex, longTypo, 3)
  assert.equal(longResults[0]?.slug, longSlugA)
  assert.equal(longResults[1]?.slug, longSlugB)

  // Shrink back to very short queries immediately after growth to prove no stale cells leak.
  assert.equal(search.suggestSimilarComponents(variedIndex, 'modla', 3)[0]?.slug, 'modal')
  assert.equal(search.suggestSimilarComponents(variedIndex, 'tabz', 3)[0]?.slug, 'tabs')
  assert.equal(search.suggestSimilarComponents(variedIndex, 'buton', 3)[0]?.slug, 'button')
})

test('lazy preview manager loads on demand, caches for synchronous re-render, and cancels stale loads on rapid navigation', async () => {
  const firstPending = deferred()
  const secondPending = deferred()
  let firstLoads = 0
  let secondLoads = 0
  let firstMounts = 0
  let secondMounts = 0
  let firstDisposals = 0
  let secondDisposals = 0

  const manager = createPreviewManager({
    alpha: () => {
      firstLoads++
      return firstPending.promise
    },
    beta: () => {
      secondLoads++
      return secondPending.promise
    },
  })

  // Synchronous existence check without loading modules or matching Object.prototype keys.
  assert.equal(manager.hasPreview('alpha'), true)
  assert.equal(manager.hasPreview('missing'), false)
  assert.equal(manager.hasPreview('toString'), false)
  assert.equal(firstLoads, 0)

  const container = document.createElement('div')
  let alphaMountedCallbacks = 0
  let betaMountedCallbacks = 0

  // Start loading alpha, then navigate to beta before alpha resolves.
  assert.equal(manager.renderPreview('alpha', container, () => { alphaMountedCallbacks++ }), true)
  assert.equal(container.getAttribute('aria-busy'), 'true')
  assert.equal(manager.renderPreview('beta', container, () => { betaMountedCallbacks++ }), true)
  assert.equal(firstLoads, 1)
  assert.equal(secondLoads, 1)

  // Resolve beta first: it mounts cleanly and clears aria-busy.
  secondPending.resolve((target) => {
    secondMounts++
    target.textContent = 'Beta preview'
    return () => { secondDisposals++ }
  })
  await flushMicrotasks()

  assert.equal(container.getAttribute('aria-busy'), null)
  assert.equal(container.textContent, 'Beta preview')
  assert.equal(secondMounts, 1)
  assert.equal(betaMountedCallbacks, 1)

  // Resolve the superseded alpha load late: it must NOT mount or overwrite beta.
  firstPending.resolve((target) => {
    firstMounts++
    target.textContent = 'Alpha preview'
    return () => { firstDisposals++ }
  })
  await flushMicrotasks()

  assert.equal(container.textContent, 'Beta preview')
  assert.equal(firstMounts, 0)
  assert.equal(alphaMountedCallbacks, 0)

  // Revisiting alpha now mounts SYNCHRONOUSLY from the resolved cache, disposing beta first.
  assert.equal(manager.renderPreview('alpha', container, () => { alphaMountedCallbacks++ }), true)
  assert.equal(secondDisposals, 1)
  assert.equal(firstLoads, 1)
  assert.equal(firstMounts, 1)
  assert.equal(alphaMountedCallbacks, 1)
  assert.equal(container.textContent, 'Alpha preview')

  // Disposing mid-flight cancels an in-progress load cleanly.
  const thirdPending = deferred()
  let thirdMounts = 0
  const cancelManager = createPreviewManager({
    gamma: () => thirdPending.promise,
  })
  assert.equal(cancelManager.renderPreview('gamma', container), true)
  assert.equal(container.getAttribute('aria-busy'), 'true')
  cancelManager.disposePreview()
  assert.equal(container.getAttribute('aria-busy'), null)
  thirdPending.resolve((target) => {
    thirdMounts++
    target.textContent = 'Gamma preview'
  })
  await flushMicrotasks()
  assert.equal(thirdMounts, 0)
  assert.equal(container.textContent, 'Alpha preview')

  // Disposing cleans up the active cached preview.
  manager.disposePreview()
  assert.equal(firstDisposals, 1)
})

test('lazy preview manager recovers from a rejected loader on retry', async () => {
  let attempts = 0
  const manager = createPreviewManager({
    flaky: async () => {
      attempts++
      if (attempts === 1) throw new Error('chunk failed')
      return (target) => {
        target.textContent = 'Recovered preview'
      }
    },
  })

  const container = document.createElement('div')
  assert.equal(manager.renderPreview('flaky', container), true)
  await flushMicrotasks()
  assert.equal(container.getAttribute('aria-busy'), null)
  assert.equal(container.textContent, '')

  assert.equal(manager.renderPreview('flaky', container), true)
  await flushMicrotasks()
  assert.equal(attempts, 2)
  assert.equal(container.textContent, 'Recovered preview')
})

test('renderHome computes stats and category groups consistently in a single pass', () => {
  const main = document.querySelector('main')
  const dispose = renderHome(main)
  try {
    const cards = main.querySelectorAll('.home__card')
    assert.equal(cards.length, registry.length)

    const catalog = main.querySelector('#component-catalog')
    assert.ok(catalog)
    const expectedLive = registry.filter((entry) => hasPreview(entry.slug)).length
    const expectedStable = registry.filter((entry) => entry.status === 'stable').length
    assert.equal(Number(catalog.getAttribute('data-total-count')), registry.length)
    assert.equal(Number(catalog.getAttribute('data-live-count')), expectedLive)
    assert.equal(Number(catalog.getAttribute('data-stable-count')), expectedStable)

    const expectedPopulated = categories.filter((cat) => registry.some((entry) => entry.category === cat))
    const detailGroups = [...main.querySelectorAll('details.home__category')]
    assert.equal(detailGroups.length, expectedPopulated.length)
    assert.deepEqual([...detailGroups].filter((group) => group.open).map((group) => group.dataset.category), ['Actions'])
    assert.equal(hasPreview('button'), true)
    assert.equal(hasPreview('toString'), false)
  } finally {
    dispose()
  }
})
