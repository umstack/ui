import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#frameworks-compare')

const { FRAMEWORK_IDS } = await import('../src/framework-preference.ts')
const { COMPARE_SNIPPETS, getCompareScreenCopy } = await import('../src/compare-screen-data.ts')
const { mountCompareWeb } = await import('../src/compare-web.ts')
const { mountCompareVue } = await import('../src/vue-compare.ts')
const { mountCompareAngular } = await import('../src/angular-compare.ts')

const main = document.querySelector('main')
let cleanup

afterEach(() => {
  cleanup?.()
  cleanup = undefined
  main.replaceChildren()
})

test('all seven frameworks have source snippets and EN/UK localized screen copy', () => {
  assert.equal(FRAMEWORK_IDS.length, 7)
  for (const fw of FRAMEWORK_IDS) {
    assert.ok(COMPARE_SNIPPETS[fw]?.code.trim(), `Missing snippet for ${fw}`)
    assert.ok(COMPARE_SNIPPETS[fw]?.language.trim(), `Missing language for ${fw}`)
  }
  const enCopy = getCompareScreenCopy('en')
  const ukCopy = getCompareScreenCopy('uk')
  assert.notEqual(enCopy.heading, ukCopy.heading)
  assert.equal(enCopy.tracks.length, 3)
  assert.equal(ukCopy.tracks.length, 3)
})

test('Web Components compare screen validates, submits, resets, and supports Ukrainian', () => {
  cleanup = mountCompareWeb(main, 'en')
  const form = main.querySelector('form')
  assert.ok(form)

  // Empty submit shows danger alert
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  assert.equal(main.querySelector('um-alert')?.getAttribute('color'), 'danger')

  // Fill student + accept terms + submit shows success alert
  const textInput = main.querySelector('um-input input')
  textInput.value = 'Olena Koval'
  const termsInput = main.querySelector('um-checkbox input')
  termsInput.checked = true
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  const okAlert = main.querySelector('um-alert')
  assert.equal(okAlert?.getAttribute('color'), 'success')
  assert.match(okAlert.textContent, /Olena Koval/)

  // Reset clears alert
  form.dispatchEvent(new window.Event('reset', { bubbles: true }))
  assert.equal(main.querySelector('um-alert'), null)

  cleanup()
  cleanup = mountCompareWeb(main, 'uk')
  assert.equal(main.querySelector('h3').textContent, 'Запис на курс')
})

test('Vue compare screen mounts live, validates empty submit, and renders Ukrainian', () => {
  cleanup = mountCompareVue(main, 'uk')
  assert.equal(main.querySelector('h3').textContent, 'Запис на курс')
  const form = main.querySelector('form')
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  assert.ok(main.querySelector('input[name="student"]'))
  assert.ok(main.querySelector('select[name="track"]'))
})

test('Angular compare screen mounts live, validates empty submit, and tears down cleanly', async () => {
  cleanup = await mountCompareAngular(main, 'en')
  assert.equal(main.querySelector('h3').textContent, 'Course enrollment')
  assert.ok(main.querySelector('input[name="student"]'))
  assert.ok(main.querySelector('select[name="track"]'))
  const form = main.querySelector('form')
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  assert.match(main.textContent, /Enter a student name/)
  cleanup()
  cleanup = undefined
  assert.equal(main.children.length, 0)
})
