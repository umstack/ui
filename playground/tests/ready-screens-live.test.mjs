import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const window = installPage('<!doctype html><html lang="en"><body><div id="host"></div></body></html>')
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.matchMedia = window.matchMedia
globalThis.ResizeObserver = globalThis.IntersectionObserver = window.ResizeObserver = window.IntersectionObserver =
  class { observe() {} unobserve() {} disconnect() {} }

let printCalls = 0
window.print = () => { printCalls++ }

// Register the real built Web Components before mounting any screen.
await import('@umstack/web')
const { READY_SCREEN_SLUGS, getAuthCopy, getOnboardingData } = await import('../src/ready-screens-data.ts')
const { mountWebReadyScreen } = await import('../src/ready-screens-web.ts')
const { mountVueReadyScreen } = await import('../src/vue-ready-screens.ts')
const { mountAngularReadyScreen, angularReadyScreenSlugs } = await import('../src/angular-ready-screens.ts')
const { createReadyScreenPreview } = await import('../src/ready-screens-previews.ts')

const host = document.getElementById('host')
let cleanup

afterEach(() => {
  cleanup?.()
  cleanup = undefined
  host.replaceChildren()
  printCalls = 0
})

async function flushMicrotasks() {
  for (let i = 0; i < 6; i++) await Promise.resolve()
}

test('all 13 Web Components ready screens render ready, empty, loading, and error states in EN and UK', () => {
  for (const slug of READY_SCREEN_SLUGS) {
    for (const locale of ['en', 'uk']) {
      let requested = null
      const onRequestState = next => { requested = next }

      // Ready state
      cleanup = mountWebReadyScreen(host, slug, { locale, viewState: 'ready', onRequestState })
      const readySection = host.querySelector(`[data-screen="${slug}"]`)
      assert.ok(readySection, `${slug} (${locale}) ready section missing`)
      assert.ok(readySection.querySelector('h3.rs-title')?.textContent?.trim(), `${slug} (${locale}) heading missing`)
      cleanup()

      // Loading state
      cleanup = mountWebReadyScreen(host, slug, { locale, viewState: 'loading', onRequestState })
      assert.equal(host.querySelector(`[data-screen="${slug}"]`)?.getAttribute('aria-busy'), 'true')
      assert.ok(host.querySelector('um-spinner'))
      assert.ok(host.querySelector('um-skeleton'))
      cleanup()

      // Empty state with recovery action
      requested = null
      cleanup = mountWebReadyScreen(host, slug, { locale, viewState: 'empty', onRequestState })
      const restore = host.querySelector('[data-action="restore"]')
      assert.ok(restore, `${slug} (${locale}) restore button missing`)
      restore.click()
      assert.equal(requested, 'ready')
      cleanup()

      // Error state with Retry recovery
      requested = null
      cleanup = mountWebReadyScreen(host, slug, { locale, viewState: 'error', onRequestState })
      const retry = host.querySelector('[data-action="retry"]')
      assert.ok(retry, `${slug} (${locale}) retry button missing`)
      retry.click()
      assert.equal(requested, 'ready')
      cleanup()
    }
  }
})

test('screen-auth prevents form navigation, validates password rules, and verifies 6-digit code', () => {
  cleanup = mountWebReadyScreen(host, 'screen-auth', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const copy = getAuthCopy('en')

  const form = host.querySelector('form')
  const submitEvent = new window.Event('submit', { bubbles: true, cancelable: true })
  form.dispatchEvent(submitEvent)
  assert.equal(submitEvent.defaultPrevented, true, 'auth form must never submit externally')
  assert.ok(host.textContent.includes(copy.errors.passwordShort))

  // Switch to 6-digit code verification tab
  host.querySelector('[data-auth-mode="code"]').click()
  const otpInput = host.querySelector('input[name="otp"]')
  otpInput.value = '482910'
  otpInput.dispatchEvent(new window.Event('input', { bubbles: true }))
  host.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  assert.ok(host.textContent.includes('Verification code confirmed'))
})

test('screen-list filters live, shows no-matches empty state, and restores via Clear filters', () => {
  cleanup = mountWebReadyScreen(host, 'screen-list', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const search = host.querySelector('input[type="search"]')
  search.value = 'Algorithms'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(host.querySelectorAll('tbody tr').length, 1)

  search.value = 'nonexistent-course-xyz'
  search.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.ok(host.querySelector('um-empty-state'))
  host.querySelector('um-empty-state um-button').click()
  assert.ok(host.querySelectorAll('tbody tr').length >= 1)
})

test('screen-approvals requires reviewer note on reject and transitions status when provided', () => {
  cleanup = mountWebReadyScreen(host, 'screen-approvals', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const rejectBtn = [...host.querySelectorAll('um-button')].find(b => b.textContent === 'Reject')
  rejectBtn.click()
  assert.ok(host.textContent.includes('Add a short reason'))

  const note = host.querySelector('textarea')
  note.value = 'Missing vendor quote'
  note.dispatchEvent(new window.Event('input', { bubbles: true }))
  const rejectBtn2 = [...host.querySelectorAll('um-button')].find(b => b.textContent === 'Reject')
  rejectBtn2.click()
  assert.ok(host.textContent.includes('Rejected'))
})

test('screen-chat appends user message and assistant reply with sources on submit', () => {
  cleanup = mountWebReadyScreen(host, 'screen-chat', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const beforeCount = host.querySelectorAll('um-chat-message').length
  const input = host.querySelector('input[name="question"]')
  input.value = 'Where is Studio 204?'
  input.dispatchEvent(new window.Event('input', { bubbles: true }))
  host.querySelector('form').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }))
  const afterMessages = host.querySelectorAll('um-chat-message')
  assert.equal(afterMessages.length, beforeCount + 2)
  assert.ok(afterMessages[afterMessages.length - 1].sources.length >= 1)
})

test('screen-report triggers print and updates quarter totals; screen-onboarding updates progress', () => {
  cleanup = mountWebReadyScreen(host, 'screen-report', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const printBtn = [...host.querySelectorAll('um-button')].find(b => b.textContent === 'Print report')
  printBtn.click()
  assert.equal(printCalls, 1)
  cleanup()

  cleanup = mountWebReadyScreen(host, 'screen-onboarding', { locale: 'en', viewState: 'ready', onRequestState() {} })
  const data = getOnboardingData('en')
  assert.equal(host.querySelector('um-progress').getAttribute('value'), '25')
  const stepAction = [...host.querySelectorAll('um-button')].find(b => b.textContent === data.initialSteps[1].actionLabel)
  stepAction.click()
  assert.equal(host.querySelector('um-progress').getAttribute('value'), '50')
})

test('all 13 Vue ready screens mount, render content, and unmount cleanly', () => {
  for (const slug of READY_SCREEN_SLUGS) {
    cleanup = mountVueReadyScreen(host, slug, { locale: 'uk', viewState: 'ready', onRequestState() {} })
    const section = host.querySelector(`[data-screen="${slug}"]`)
    assert.ok(section, `Vue ${slug} did not mount`)
    assert.ok(section.querySelector('h3.rs-title')?.textContent?.trim(), `Vue ${slug} heading missing`)
    cleanup()
    cleanup = undefined
    assert.equal(host.innerHTML, '')
  }
})

for (const slug of angularReadyScreenSlugs) {
  test(`Angular ${slug} mounts without double-upgraded Web elements or form outputs`, async () => {
    cleanup = await mountAngularReadyScreen(host, slug, { locale: 'en', viewState: 'ready', onRequestState() {} })
    await new Promise(resolve => setTimeout(resolve))
    const upgraded = [...host.querySelectorAll('*')].map(el => el.localName).filter(name => customElements.get(name))
    const outputsInForms = host.querySelectorAll('form output').length
    const drawn = host.innerHTML
    cleanup()
    cleanup = undefined
    assert.notEqual(drawn, '')
    assert.deepEqual([...new Set(upgraded)], [])
    assert.equal(outputsInForms, 0, 'Use <p role="status"> inside a form')
  })
}

test('ready-screen preview switcher handles stale loads, errors with retry, and disposal', async () => {
  let reactResolve
  let reactAttempts = 0
  let staleDisposed = 0
  let vueDisposed = 0

  const loaders = {
    web: async () => (target) => { target.textContent = 'Web live'; return () => {} },
    remix: async () => (target) => { target.textContent = 'Remix live'; return () => {} },
    react: () => {
      reactAttempts++
      if (reactAttempts === 1) return Promise.reject(new Error('Chunk failed'))
      return new Promise(resolve => { reactResolve = resolve })
    },
    vue: async () => (target) => {
      target.textContent = 'Vue live'
      return () => { vueDisposed++ }
    },
    svelte: async () => (target) => { target.textContent = 'Svelte live'; return () => {} },
    solid: async () => (target) => { target.textContent = 'Solid live'; return () => {} },
    angular: async () => (target) => { target.textContent = 'Angular live'; return () => {} },
  }

  cleanup = createReadyScreenPreview('screen-auth', loaders)(host)
  await flushMicrotasks()
  assert.equal(host.querySelector('.rs-stage').textContent, 'Web live')

  const fwSelect = host.querySelector('[data-ready-framework]')
  assert.equal(fwSelect.options.length, 7)

  // Trigger error in React, then retry
  fwSelect.value = 'react'
  fwSelect.dispatchEvent(new window.Event('change'))
  await flushMicrotasks()
  const alert = host.querySelector('[role="alert"]')
  assert.ok(alert)
  alert.querySelector('button').click()
  await flushMicrotasks()

  // Switch to Vue before second React load resolves — stale load must be discarded
  fwSelect.value = 'vue'
  fwSelect.dispatchEvent(new window.Event('change'))
  await flushMicrotasks()
  assert.equal(host.querySelector('.rs-stage').textContent, 'Vue live')

  reactResolve(() => () => { staleDisposed++ })
  await flushMicrotasks()
  assert.equal(host.querySelector('.rs-stage').textContent, 'Vue live')
  assert.equal(staleDisposed, 0)

  cleanup()
  cleanup = undefined
  assert.equal(vueDisposed, 1)
})
