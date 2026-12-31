import { flushSync, mount, tick, unmount } from 'svelte'
import { expect, it, vi } from 'vitest'
import { transferListContract } from '../../core/test-support/transfer-list-contract.js'
import Harness from './TransferListHarness.svelte'

transferListContract('Svelte', (host, initial) => {
  const app = mount(Harness, { target: host, props: { initial } })
  const flush = async () => {
    flushSync()
    await tick()
    flushSync()
  }
  return {
    update: async next => {
      app.update(next)
      await flush()
    },
    flush,
    destroy: () => unmount(app),
  }
})

it('does not move a selected item that is disabled in place', async () => {
  const change = vi.fn()
  const host = document.createElement('div')
  document.body.append(host)
  const app = mount(Harness, { target: host, props: { initial: {
    items: [{ value: 'anna', label: 'Anna' }, { value: 'emil', label: 'Emil' }], onValueChange: change,
  } } })
  flushSync()
  host.querySelector<HTMLElement>('[role="option"]')!.click()
  flushSync()
  app.disable(0)
  flushSync()
  expect(host.querySelector('[role="option"]')!.getAttribute('aria-selected')).not.toBe('true')
  host.querySelector<HTMLElement>('[data-transfer-action="add"]')!.click()
  flushSync()
  expect(change).not.toHaveBeenCalled()
  await unmount(app)
  host.remove()
})
