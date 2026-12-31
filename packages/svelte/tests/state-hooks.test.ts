import { flushSync, mount, tick, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import { stateHooksContract } from '../../core/test-support/state-hooks-contract.js'
import StateHooksHarness from './StateHooksHarness.svelte'
import StateHooksOnceHarness from './StateHooksOnceHarness.svelte'

stateHooksContract('Svelte', (host, env) => {
  const app = mount(StateHooksHarness, { target: host, props: { env } })
  const flush = async () => {
    flushSync()
    await tick()
  }
  return {
    flush,
    destroy: () => unmount(app),
  }
})

it('stays seen in once mode when the element is replaced', () => {
  const callbacks: IntersectionObserverCallback[] = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: IntersectionObserverCallback) { callbacks.push(callback) }
    observe() {}
    disconnect() {}
  })
  const host = document.createElement('div')
  const app = mount(StateHooksOnceHarness, { target: host })
  flushSync()
  callbacks.at(-1)!([
    { target: host.querySelector('div')!, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry,
  ], {} as IntersectionObserver)
  flushSync()
  expect(host.querySelector('output')!.textContent).toBe('true')
  host.querySelector('button')!.click()
  flushSync()
  expect(host.querySelector('div')!.dataset.version).toBe('2')
  expect(host.querySelector('output')!.textContent).toBe('true')
  void unmount(app)
  vi.unstubAllGlobals()
})
