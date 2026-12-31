import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { trackPageResources } from '../../test-support/page-resources.js'

// The memory check of the overlays is only worth something when it sees every kind of leak.
describe('trackPageResources', () => {
  let page: ReturnType<typeof trackPageResources>
  let before: Record<string, number>
  beforeEach(() => {
    page = trackPageResources()
    before = page.read()
  })
  afterEach(() => {
    page.stop()
    document.body.replaceChildren()
  })

  it.each<[string, () => void, Record<string, number>]>([
    ['an element', () => document.body.append(document.createElement('dialog')), { nodes: 1 }],
    ['a listener on the window', () => window.addEventListener('resize', () => {}), { 'listeners: window resize': 1 }],
    ['listeners on the document', () => { for (let i = 0; i < 3; i++) document.addEventListener('keydown', () => {}, true) }, { 'listeners: document keydown (capture)': 3 }],
    ['a listener on an element of the page', () => document.body.addEventListener('click', () => {}), { 'listeners: body click': 1 }],
    ['a listener whose signal is never aborted', () => document.addEventListener('click', () => {}, { signal: new AbortController().signal }), { 'listeners: document click': 1 }],
    ['a listener removed with the wrong capture flag', () => {
      const listener = () => {}
      document.addEventListener('focus', listener, true)
      document.removeEventListener('focus', listener)
    }, { 'listeners: document focus (capture)': 1 }],
    ['an observer', () => new MutationObserver(() => {}).observe(document.body, { childList: true }), { observers: 1 }],
    ['an interval', () => { setInterval(() => {}, 1e6) }, { intervals: 1 }],
  ])('sees %s that stays', (_, leak, growth) => {
    leak()
    const after = page.read()
    expect(Object.fromEntries(Object.keys(after).filter(key => after[key] !== before[key]).map(key => [key, after[key]! - (before[key] ?? 0)]))).toEqual(growth)
  })

  it('sees nothing when everything is cleaned up', () => {
    const listener = () => {}
    const controller = new AbortController()
    window.addEventListener('resize', listener)
    window.addEventListener('resize', listener)
    window.removeEventListener('resize', listener)
    document.addEventListener('click', () => {}, { signal: controller.signal })
    controller.abort()
    document.addEventListener('click', () => {}, { signal: controller.signal })
    document.addEventListener('toggle', () => {}, { once: true })
    document.dispatchEvent(new Event('toggle'))
    const element = document.body.appendChild(document.createElement('button'))
    element.addEventListener('click', () => {})
    element.remove()
    const observer = new MutationObserver(() => {})
    observer.observe(document.body, { childList: true })
    observer.disconnect()
    clearInterval(setInterval(() => {}, 1e6))
    expect(page.read()).toEqual(before)
  })
})
