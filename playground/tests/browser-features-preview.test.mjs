import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

installPage('<!doctype html><html lang="en"><body><main></main></body></html>', 'http://localhost:3000/#browser-features')

// Register @umstack/web elements used inside the live preview.
await import('@umstack/web')
const { browserFeaturesPreview } = await import('../src/browser-features-previews.ts')
const { setLocale } = await import('../src/i18n.ts')
const main = document.querySelector('main')
let dispose

afterEach(() => {
  dispose?.()
  dispose = undefined
  main.replaceChildren()
  setLocale('en')
})

test('renders all 10 live browser-feature demos and clearly indicates fallback usage', async () => {
  const unsupportedEnv = {
    CSSScopeRule: undefined,
    styleQueriesSupported: false,
    cssHighlights: undefined,
    Highlight: undefined,
    htmlButtonPrototype: {},
    toggleEventPrototype: {},
    trustedTypes: null,
    CustomElementRegistry: function Illegal() { throw new TypeError('Illegal constructor') },
    document,
    cssSupports: () => false,
    matchMedia: () => ({ matches: false }),
  }

  dispose = browserFeaturesPreview(main, { env: unsupportedEnv })

  // Summary matrix has all 10 features and marks them as fallback in unsupported env.
  const summaryItems = [...main.querySelectorAll('[data-feature-summary]')]
  assert.equal(summaryItems.length, 10)
  for (const item of summaryItems) {
    assert.equal(item.querySelector('.bf-pill').dataset.mode, 'fallback')
    assert.match(item.textContent, /Using fallback/)
  }

  // 686: fallback mirrors parent variant/color onto data-um-style-*.
  const sqZone = main.querySelector('.bf-style-query-zone')
  assert.equal(sqZone.dataset.umStyleVariant, 'flat')
  assert.equal(sqZone.dataset.umStyleColor, 'primary')

  // 687: highlight fallback wraps matches without mutating after dispose.
  const passage = main.querySelector('#bf-hl-passage')
  assert.ok(passage.querySelectorAll('mark.um-search-mark').length >= 2)
  assert.match(main.querySelector('#bf-hl-status').textContent, /fallback/)

  // 688: command button exists with commandfor/command.
  const cmdBtn = main.querySelector('#bf-cmd-open')
  assert.equal(cmdBtn.getAttribute('commandfor'), 'bf-command-modal-dialog')
  assert.equal(cmdBtn.getAttribute('command'), 'show-modal')

  // 690: three buttons target the shared popover.
  const pop = main.querySelector('#bf-shared-popover')
  const trigger = main.querySelector('#bf-pop-btn-grading')
  trigger.click()
  const toggleOpen = new window.Event('toggle')
  Object.defineProperty(toggleOpen, 'newState', { value: 'open' })
  pop.dispatchEvent(toggleOpen)
  assert.match(main.querySelector('#bf-popover-source-status').textContent, /Grading/)

  // 691: Trusted Types fallback escapes HTML payloads.
  assert.match(main.querySelector('#bf-csp-output').textContent, /&lt;img/)

  // 692: Scoped element registry trial renders fallback finding.
  assert.ok(main.querySelector('.bf-trial-fallback'))

  // 693: Base select comparison renders standard and styled-picker selects.
  assert.ok(main.querySelector('#bf-select-standard'))
  assert.equal(main.querySelector('#bf-select-base').hasAttribute('styled-picker'), true)

  // 694: View transition Next/Back updates step and reports direction.
  main.querySelector('#bf-vt-next').click()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.match(main.querySelector('#bf-vt-panel').textContent, /2\. Modules/)
  assert.match(main.querySelector('#bf-vt-status').textContent, /Direction: forward/)
  main.querySelector('#bf-vt-prev').click()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.match(main.querySelector('#bf-vt-panel').textContent, /1\. Course overview/)
  assert.match(main.querySelector('#bf-vt-status').textContent, /Direction: back/)

  // Cleanup restores <mark> elements.
  dispose()
  dispose = undefined
  assert.equal(passage.querySelectorAll('mark.um-search-mark').length, 0)
})

test('renders native badges when browser features are supported and translates to Ukrainian', () => {
  class FakeRegistry {
    map = new Map()
    define(name, ctor) { this.map.set(name, ctor) }
    get(name) { return this.map.get(name) }
  }
  class FakeHighlight {}
  const supportedEnv = {
    CSSScopeRule: function CSSScopeRule() {},
    styleQueriesSupported: true,
    cssHighlights: new Map(),
    Highlight: FakeHighlight,
    htmlButtonPrototype: { commandForElement: null, command: '' },
    toggleEventPrototype: { source: null },
    trustedTypes: { createPolicy: (_n, r) => ({ createHTML: v => r.createHTML(v) }) },
    CustomElementRegistry: FakeRegistry,
    document: Object.assign(Object.create(document), { startViewTransition: () => ({}) }),
    cssSupports: () => true,
    matchMedia: () => ({ matches: false }),
  }

  setLocale('uk')
  dispose = browserFeaturesPreview(main, { env: supportedEnv })

  assert.match(main.querySelector('#bf-summary').textContent, /Стан підтримки у вашому браузері/)
  const pills = [...main.querySelectorAll('[data-feature-summary] .bf-pill')]
  assert.equal(pills.length, 10)
  for (const pill of pills) {
    assert.equal(pill.dataset.mode, 'native')
    assert.equal(pill.textContent, 'Нативно')
  }
  // 687 native mode inserts zero <mark> nodes even though Ukrainian matches exist.
  assert.equal(main.querySelectorAll('#bf-hl-passage mark').length, 0)
  assert.match(main.querySelector('#bf-hl-status').textContent, /Збігів: 2/)
  // 692 native trial mounts both v1.0 and v2.0 shadow hosts.
  assert.equal(main.querySelectorAll('[data-trial-version]').length, 2)
})
