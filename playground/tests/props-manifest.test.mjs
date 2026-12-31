import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#props-manifest')

const { renderPropsManifest } = await import('../src/views/props-manifest.ts')
const { setLocale } = await import('../src/i18n.ts')
const main = document.querySelector('main')
let dispose

afterEach(async () => {
  dispose?.()
  dispose = undefined
  main.replaceChildren()
  await setLocale('en')
})

test('props manifest page renders stats, filters components/props, and switches frameworks', () => {
  dispose = renderPropsManifest(main)

  const stats = [...main.querySelectorAll('.props-manifest__stat-val')].map(el => Number(el.textContent))
  assert.ok(stats[0] >= 100, 'component count')
  assert.equal(stats[1], 7, 'framework count')
  assert.ok(stats[2] >= 5000, 'prop count')

  // Default selected component is Button in react
  assert.equal(main.querySelector('.props-manifest__detail h2').textContent, 'Button')
  const reactProps = [...main.querySelectorAll('.props-manifest__detail tbody th code')].map(el => el.textContent)
  assert.ok(reactProps.includes('variant'))

  // Switch to Remix -> shows stage:setup flags
  const fwSelect = main.querySelector('#manifest-framework')
  fwSelect.value = 'remix'
  fwSelect.dispatchEvent(new window.Event('change', { bubbles: true }))
  const flags = [...main.querySelectorAll('.props-manifest__flag')].map(el => el.textContent)
  assert.ok(flags.includes('stage:setup'))

  // Switch to Angular -> shows selector `um-btn`
  fwSelect.value = 'angular'
  fwSelect.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.match(main.querySelector('.props-manifest__meta').textContent, /um-btn/)

  // Search for a specific prop (`currencyName` belongs to MoneyField only)
  const search = main.querySelector('#manifest-search')
  search.value = 'currencyName'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(main.querySelector('.props-manifest__detail h2').textContent, 'MoneyField')
})

test('choosing a component keeps keyboard focus on its button and names inherited HTML attributes', () => {
  dispose = renderPropsManifest(main)
  const item = [...main.querySelectorAll('.props-manifest__item')].find(el => el.textContent.startsWith('Pagination'))
  item.focus()
  item.click()
  assert.equal(document.activeElement, item)
  assert.deepEqual([...main.querySelectorAll('.props-manifest__item[aria-pressed="true"]')], [item])
  assert.equal(main.querySelector('.props-manifest__detail h2').textContent, 'Pagination')
  assert.match(main.querySelector('.props-manifest__meta').textContent, /HTMLAttributes.*without children, onChange/)
})

test('props manifest page renders shared core union types and Ukrainian localization', async () => {
  await setLocale('uk')
  dispose = renderPropsManifest(main)

  assert.equal(main.querySelector('h1').textContent, 'Список властивостей')
  const sharedTypeNames = [...main.querySelectorAll('.props-manifest__types tbody th code')].map(el => el.textContent)
  assert.ok(sharedTypeNames.includes('ButtonVariant'))
  assert.ok(sharedTypeNames.includes('SemanticColor'))
})
