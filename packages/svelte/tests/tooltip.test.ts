import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import Tooltip from '../src/Tooltip.svelte'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

it('attaches the window Escape listener only while open and removes it on close and unmount', async () => {
  vi.useFakeTimers()
  const addSpy = vi.spyOn(window, 'addEventListener')
  const removeSpy = vi.spyOn(window, 'removeEventListener')
  const container = document.createElement('div')
  document.body.append(container)

  const app = mount(Tooltip, { target: container, props: { content: 'Help text' } })
  flushSync()

  const keydownAdds = () => addSpy.mock.calls.filter(([type]) => type === 'keydown').length
  const keydownRemoves = () => removeSpy.mock.calls.filter(([type]) => type === 'keydown').length
  expect(keydownAdds()).toBe(0)

  const trigger = container.querySelector<HTMLElement>('.tooltip-trigger')!
  const tooltip = container.querySelector<HTMLElement>('.tooltip')!

  trigger.dispatchEvent(new Event('pointerenter'))
  vi.advanceTimersByTime(0)
  expect(tooltip.hasAttribute('data-open')).toBe(true)
  expect(keydownAdds()).toBe(1)

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  vi.advanceTimersByTime(0)
  expect(tooltip.hasAttribute('data-open')).toBe(false)
  expect(keydownRemoves()).toBe(1)

  // Reopen and unmount directly to verify unmount cleanup detaches listener.
  trigger.dispatchEvent(new Event('pointerenter'))
  vi.advanceTimersByTime(0)
  expect(keydownAdds()).toBe(2)
  await unmount(app)
  expect(keydownRemoves()).toBe(2)
})
