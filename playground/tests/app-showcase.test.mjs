import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#real-apps')

const { registry } = await import('../src/registry.ts')
const { setLocale } = await import('../src/i18n.ts')
const { getAppShowcaseSlots, listAllAppShowcaseSlots } = await import('../src/app-showcase-model.ts')
const { renderRealAppsPage } = await import('../src/views/app-showcase.ts')

const main = document.querySelector('main')

afterEach(() => {
  main.replaceChildren()
  setLocale('en')
})

test('every registry component and any newly added component receives a placeholder screenshot slot', () => {
  const slots = listAllAppShowcaseSlots(registry)
  assert.ok(slots.length >= registry.length)
  for (const slot of slots) {
    assert.equal(slot.status, 'placeholder')
    assert.equal(slot.imageSrc, undefined)
    assert.match(slot.suggestedFile, /^playground\/public\/app-shots\/.+\.png$/)
    assert.ok(slot.screenTitle.en.trim() && slot.screenTitle.uk.trim())
  }

  const synthetic = getAppShowcaseSlots({ slug: 'new-scheduler', name: 'NewScheduler', category: 'Data Display' })
  assert.equal(synthetic.length, 1)
  assert.equal(synthetic[0].suggestedFile, 'playground/public/app-shots/new-scheduler-usage.png')
})

test('real apps page filters between priority and all slots, filters by category, and renders Ukrainian', () => {
  renderRealAppsPage(main)
  assert.equal(main.querySelector('h1').textContent, 'In real apps')
  const priorityCards = main.querySelectorAll('.app-shot__card').length
  assert.ok(priorityCards >= 10 && priorityCards < registry.length)

  const allBtn = [...main.querySelectorAll('.app-shot__filter-btn')].find(btn => btn.textContent.includes('All components'))
  allBtn.click()
  assert.equal(main.querySelectorAll('.app-shot__card').length, registry.length)

  const select = main.querySelector('#real-apps-category')
  select.value = 'Overlay'
  select.dispatchEvent(new window.Event('change', { bubbles: true }))
  const overlayCount = registry.filter(entry => entry.category === 'Overlay').length
  assert.equal(main.querySelectorAll('.app-shot__card').length, overlayCount)

  // Every mockup SVG has role="img" and aria-label
  for (const svg of main.querySelectorAll('.app-shot__svg')) {
    assert.equal(svg.getAttribute('role'), 'img')
    assert.ok(svg.getAttribute('aria-label'))
  }

  setLocale('uk')
  renderRealAppsPage(main)
  assert.equal(main.querySelector('h1').textContent, 'У реальних застосунках')
})
