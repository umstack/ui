import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const win = installPage(
  '<!doctype html><html lang="en"><head><meta name="theme-color" content="#f6f4f0"></head><body><div id="host"></div></body></html>',
  'http://localhost:3000/#button',
)

const mediaListeners = new Set()
const systemDarkMedia = {
  matches: false,
  media: '(prefers-color-scheme: dark)',
  addEventListener(_event, listener) {
    mediaListeners.add(listener)
  },
  removeEventListener(_event, listener) {
    mediaListeners.delete(listener)
  },
}

function setOsDark(dark) {
  systemDarkMedia.matches = dark
  for (const listener of [...mediaListeners]) {
    listener({ matches: dark })
  }
}

win.matchMedia = (query) => {
  if (query === '(prefers-color-scheme: dark)') return systemDarkMedia
  return { matches: false, media: query, addEventListener() {}, removeEventListener() {} }
}

const { setLocale } = await import('../src/i18n.ts')
await setLocale('en')
const { getTheme, setTheme, subscribeTheme } = await import('../src/theme.ts')
const {
  applyPreviewTheme,
  createPreviewThemeSwitch,
  createThemeToggleButton,
  previewThemeAnnouncement,
} = await import('../src/theme-switch.ts')

const host = document.getElementById('host')
const disposers = []

afterEach(async () => {
  while (disposers.length > 0) disposers.pop()?.()
  host.replaceChildren()
  document.documentElement.removeAttribute('dir')
  setOsDark(false)
  setTheme('system')
  await setLocale('en')
  window.localStorage.clear()
})

test('topbar quick theme toggle renders accessible SVG icons, flips theme, and stays synced with select and OS changes', () => {
  const select = document.createElement('select')
  select.id = 'playground-theme'
  for (const value of ['system', 'light', 'dark']) {
    const option = document.createElement('option')
    option.value = value
    option.textContent = value
    select.appendChild(option)
  }
  select.value = getTheme()
  const unsubSelect = subscribeTheme(() => {
    select.value = getTheme()
  })
  disposers.push(unsubSelect)

  const toggle = createThemeToggleButton()
  disposers.push(toggle.dispose)
  host.append(select, toggle.element)

  assert.equal(toggle.element.id, 'playground-theme-toggle')
  assert.equal(toggle.element.type, 'button')
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'false')
  assert.equal(toggle.element.getAttribute('aria-label'), 'Dark theme')
  assert.equal(toggle.element.getAttribute('title'), 'Switch to dark theme')
  assert.equal(toggle.element.dataset.resolvedTheme, 'light')

  const svgs = toggle.element.querySelectorAll('svg')
  assert.equal(svgs.length, 2)
  for (const svg of svgs) {
    assert.equal(svg.getAttribute('aria-hidden'), 'true')
  }

  // Clicking once flips system-light -> explicit dark and syncs select + root DOM.
  toggle.element.click()
  assert.equal(getTheme(), 'dark')
  assert.equal(select.value, 'dark')
  assert.equal(document.documentElement.dataset.theme, 'dark')
  assert.equal(document.documentElement.classList.contains('dark'), true)
  assert.equal(document.documentElement.classList.contains('light'), false)
  assert.equal(document.documentElement.style.colorScheme, 'dark')
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'true')
  assert.equal(toggle.element.getAttribute('title'), 'Switch to light theme')
  assert.equal(toggle.element.dataset.resolvedTheme, 'dark')

  // External change back to system follows OS prefers-color-scheme changes.
  setTheme('system')
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'false')
  setOsDark(true)
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'true')
  assert.equal(toggle.element.getAttribute('title'), 'Switch to light theme')
  assert.equal(document.documentElement.dataset.theme, 'dark')
})

test('topbar quick theme toggle localizes in English and Ukrainian and unsubscribes on dispose', async () => {
  const toggle = createThemeToggleButton()
  host.append(toggle.element)

  await setLocale('uk')
  toggle.sync()
  assert.equal(toggle.element.getAttribute('aria-label'), 'Темна тема')
  assert.equal(toggle.element.getAttribute('title'), 'Увімкнути темну тему')

  toggle.element.click()
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'true')
  assert.equal(toggle.element.getAttribute('title'), 'Увімкнути світлу тему')

  toggle.dispose()
  setTheme('light')
  // Disposed button is no longer updated by theme store notifications.
  assert.equal(toggle.element.getAttribute('aria-pressed'), 'true')
  assert.equal(toggle.element.dataset.resolvedTheme, 'dark')
})

test('per-preview theme switch applies light, dark, and inherit overrides on the preview container and announces changes', () => {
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

  assert.equal(switcher.element.getAttribute('role'), 'radiogroup')
  assert.equal(switcher.element.getAttribute('aria-label'), 'Preview theme')

  const radios = [...switcher.element.querySelectorAll('[role="radio"]')]
  assert.deepEqual(radios.map(radio => radio.textContent), ['Inherit', 'Light', 'Dark'])
  assert.deepEqual(radios.map(radio => radio.getAttribute('aria-checked')), ['true', 'false', 'false'])
  assert.deepEqual(radios.map(radio => radio.getAttribute('tabindex')), ['0', '-1', '-1'])

  // Clicking already selected option does not re-emit change.
  radios[0].click()
  assert.deepEqual(changes, [])

  // Switch to Dark.
  radios[2].click()
  assert.deepEqual(changes, ['dark'])
  assert.equal(switcher.getValue(), 'dark')
  assert.deepEqual(radios.map(radio => radio.getAttribute('aria-checked')), ['false', 'false', 'true'])
  assert.deepEqual(radios.map(radio => radio.getAttribute('tabindex')), ['-1', '-1', '0'])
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

test('per-preview theme switch supports keyboard navigation in LTR and RTL and localizes to Ukrainian', async () => {
  const changes = []
  const switcher = createPreviewThemeSwitch({
    value: 'inherit',
    onChange(next) {
      changes.push(next)
    },
  })
  host.append(switcher.element)

  const radios = [...switcher.element.querySelectorAll('[role="radio"]')]
  const press = (target, key) => {
    target.focus()
    target.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  }

  // LTR: ArrowRight moves forward inherit -> light -> dark -> inherit.
  press(radios[0], 'ArrowRight')
  assert.equal(switcher.getValue(), 'light')
  assert.equal(document.activeElement, radios[1])

  press(radios[1], 'End')
  assert.equal(switcher.getValue(), 'dark')
  assert.equal(document.activeElement, radios[2])

  press(radios[2], 'ArrowRight')
  assert.equal(switcher.getValue(), 'inherit')
  assert.equal(document.activeElement, radios[0])

  press(radios[0], 'ArrowLeft')
  assert.equal(switcher.getValue(), 'dark')
  assert.equal(document.activeElement, radios[2])

  press(radios[2], 'Home')
  assert.equal(switcher.getValue(), 'inherit')
  assert.equal(document.activeElement, radios[0])

  // ArrowDown / ArrowUp also move forward / backward.
  press(radios[0], 'ArrowDown')
  assert.equal(switcher.getValue(), 'light')
  press(radios[1], 'ArrowUp')
  assert.equal(switcher.getValue(), 'inherit')

  // RTL: ArrowLeft moves forward (inherit -> light), ArrowRight moves backward (light -> inherit).
  document.documentElement.setAttribute('dir', 'rtl')
  press(radios[0], 'ArrowLeft')
  assert.equal(switcher.getValue(), 'light')
  assert.equal(document.activeElement, radios[1])

  press(radios[1], 'ArrowRight')
  assert.equal(switcher.getValue(), 'inherit')
  assert.equal(document.activeElement, radios[0])

  // Ukrainian localization updates radiogroup label, option labels, and announcements.
  await setLocale('uk')
  switcher.syncLocale()
  assert.equal(switcher.element.getAttribute('aria-label'), 'Тема демо')
  assert.deepEqual(radios.map(radio => radio.textContent), ['Як сторінка', 'Світла', 'Темна'])
  assert.equal(previewThemeAnnouncement('inherit'), 'Тема демо наслідує тему сторінки.')
  assert.equal(previewThemeAnnouncement('light'), 'Тему демо змінено на світлу.')
  assert.equal(previewThemeAnnouncement('dark'), 'Тему демо змінено на темну.')
  assert.deepEqual(changes, ['light', 'dark', 'inherit', 'dark', 'inherit', 'light', 'inherit', 'light', 'inherit'])
})
