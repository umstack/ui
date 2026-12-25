import assert from 'node:assert/strict'
import { test } from 'node:test'
import { installPage } from './support/page-dom.mjs'
import './support/source-modules.mjs'

const window = installPage('<!doctype html><body></body>')
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
globalThis.matchMedia = window.matchMedia
globalThis.ResizeObserver = globalThis.IntersectionObserver = window.ResizeObserver = window.IntersectionObserver =
  class { observe() {} unobserve() {} disconnect() {} }

// The catalog page registers the Web elements before it mounts a framework demo.
await import('@umstack/web')
const { mount, angularKinds } = await import('../src/angular-catalog-examples.ts')

for (const kind of angularKinds) {
  test(`the Angular ${kind} demo is not drawn a second time by a Web element`, async () => {
    const container = document.body.appendChild(document.createElement('div'))
    const unmount = await mount(container, kind)
    await new Promise(resolve => setTimeout(resolve))
    const upgraded = [...container.querySelectorAll('*')].map(element => element.localName).filter(name => customElements.get(name))
    const drawn = container.innerHTML
    unmount()
    container.remove()
    assert.notEqual(drawn, '')
    assert.deepEqual([...new Set(upgraded)], [])
  })
}
