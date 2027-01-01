import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage(
  '<!doctype html><html lang="en"><head><meta name="theme-color" content="#f6f4f0"></head><body><div id="host"></div></body></html>',
  'http://localhost:3000/#button',
)

const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const {
  applyPreviewTheme,
  createPreviewThemeSwitch,
  previewThemeAnnouncement,
} = await import('../src/theme-switch.ts')

const host = document.getElementById('host')

afterEach(async () => {
  host.replaceChildren()
  document.documentElement.removeAttribute('dir')
  await setLocale('en')
  window.localStorage.clear()
})

test('per-preview theme switch renders a native fieldset radio group and applies light, dark, and inherit overrides', () => {
  const container = document.createElement('div')
  container.className = 'preview__container'
  const feedback = document.createElement('p')
  feedback.setAttribute('role', 'status')

  const changes = []
  const switcher = createPreviewThemeSwitch({
    value: 'inherit',
    onChange(next) {
      changes.push(next)
      applyPreviewTheme(container, next)
      feedback.textContent = previewThemeAnnouncement(next)
    },
  })
  host.append(switcher.element, container, feedback)

  assert.equal(switcher.element.tagName, 'FIELDSET')
  const legend = switcher.element.querySelector('legend')
  assert.ok(legend)
  assert.equal(legend.textContent, 'Preview theme')

  const radios = [...switcher.element.querySelectorAll('input[type="radio"]')]
  const labels = [...switcher.element.querySelectorAll('label.preview__theme-option')]
  assert.deepEqual(labels.map((label) => label.textContent), ['Inherit', 'Light', 'Dark'])
  assert.deepEqual(radios.map((radio) => radio.checked), [true, false, false])

  // Clicking already selected option does not re-emit change.
  radios[0].click()
  assert.deepEqual(changes, [])

  // Switch to Dark.
  radios[2].click()
  assert.deepEqual(changes, ['dark'])
  assert.equal(switcher.getValue(), 'dark')
  assert.deepEqual(radios.map((radio) => radio.checked), [false, false, true])
  assert.equal(container.dataset.theme, 'dark')
  assert.equal(container.classList.contains('dark'), true)
  assert.equal(container.classList.contains('light'), false)
  assert.equal(container.style.colorScheme, 'dark')
  assert.equal(feedback.textContent, 'Preview theme set to dark.')

  // Switch to Light.
  radios[1].click()
  assert.deepEqual(changes, ['dark', 'light'])
  assert.equal(container.dataset.theme, 'light')
  assert.equal(container.classList.contains('light'), true)
  assert.equal(container.classList.contains('dark'), false)
  assert.equal(container.style.colorScheme, 'light')
  assert.equal(feedback.textContent, 'Preview theme set to light.')

  // Switch back to Inherit removes all overrides cleanly.
  radios[0].click()
  assert.deepEqual(changes, ['dark', 'light', 'inherit'])
  assert.equal(container.hasAttribute('data-theme'), false)
  assert.equal(container.classList.contains('light'), false)
  assert.equal(container.classList.contains('dark'), false)
  assert.equal(container.style.colorScheme, '')
  assert.equal(feedback.textContent, 'Preview theme set to inherit the page theme.')
})

test('per-preview theme switch supports setValue with focus and localizes to Ukrainian', async () => {
  const changes = []
  const switcher = createPreviewThemeSwitch({
    value: 'inherit',
    onChange(next) {
      changes.push(next)
    },
  })
  host.append(switcher.element)

  const radios = [...switcher.element.querySelectorAll('input[type="radio"]')]
  const labels = [...switcher.element.querySelectorAll('label.preview__theme-option')]
  const legend = switcher.element.querySelector('legend')
  assert.ok(legend)

  switcher.setValue('dark', { focus: true })
  assert.equal(switcher.getValue(), 'dark')
  assert.equal(document.activeElement, radios[2])
  assert.equal(radios[2].checked, true)

  switcher.setValue('light', { notify: false })
  assert.equal(switcher.getValue(), 'light')
  assert.equal(radios[1].checked, true)
  assert.deepEqual(changes, ['dark'])

  await setLocale('uk')
  switcher.syncLocale()
  assert.equal(legend.textContent, 'Тема демо')
  assert.deepEqual(labels.map((label) => label.textContent), ['Як сторінка', 'Світла', 'Темна'])
  assert.equal(previewThemeAnnouncement('inherit'), 'Тема демо наслідує тему сторінки.')
  assert.equal(previewThemeAnnouncement('light'), 'Тему демо змінено на світлу.')
  assert.equal(previewThemeAnnouncement('dark'), 'Тему демо змінено на темну.')
})
