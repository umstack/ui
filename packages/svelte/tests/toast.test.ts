import { flushSync, mount, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import Toast from '../src/Toast.svelte'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function renderToast(props: Record<string, unknown> = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const closed = vi.fn()
  const app = mount(Toast, { target: container, props: { ...props, onclose: closed } })
  flushSync()
  return {
    container,
    toast: container.querySelector<HTMLElement>('.toast')!,
    closed,
    destroy: async () => { await unmount(app); container.remove() },
  }
}

it('auto-closes once after duration elapses and stays persistent when duration is omitted', async () => {
  vi.useFakeTimers()
  const persistent = renderToast()
  vi.advanceTimersByTime(60_000)
  expect(persistent.closed).not.toHaveBeenCalled()
  await persistent.destroy()

  const timed = renderToast({ duration: 3000, closeable: true })
  vi.advanceTimersByTime(2999)
  expect(timed.closed).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(timed.closed).toHaveBeenCalledTimes(1)
  timed.container.querySelector<HTMLButtonElement>('.toast-close')!.click()
  expect(timed.closed).toHaveBeenCalledTimes(1)
  await timed.destroy()
})

it('pauses countdown on hover, focus, and hidden page, and cleans up on unmount', async () => {
  vi.useFakeTimers()
  const { toast, closed, destroy } = renderToast({ duration: 4000, closeable: true })

  vi.advanceTimersByTime(1000)
  toast.dispatchEvent(new Event('pointerenter'))
  expect(toast.hasAttribute('data-paused')).toBe(true)
  vi.advanceTimersByTime(5000)
  expect(closed).not.toHaveBeenCalled()

  toast.dispatchEvent(new Event('pointerleave'))
  expect(toast.hasAttribute('data-paused')).toBe(false)
  vi.advanceTimersByTime(1000)

  toast.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  expect(toast.hasAttribute('data-paused')).toBe(true)
  vi.advanceTimersByTime(5000)
  expect(closed).not.toHaveBeenCalled()

  toast.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  expect(toast.hasAttribute('data-paused')).toBe(false)

  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(toast.hasAttribute('data-paused')).toBe(true)
  vi.advanceTimersByTime(5000)
  expect(closed).not.toHaveBeenCalled()

  hidden.mockReturnValue(false)
  document.dispatchEvent(new Event('visibilitychange'))
  expect(toast.hasAttribute('data-paused')).toBe(false)

  await destroy()
  vi.advanceTimersByTime(10_000)
  expect(closed).not.toHaveBeenCalled()
})

it('cancels the timer when manually dismissed so onclose fires only once', async () => {
  vi.useFakeTimers()
  const { container, closed, destroy } = renderToast({ duration: 2000, closeable: true })
  container.querySelector<HTMLButtonElement>('.toast-close')!.click()
  expect(closed).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(5000)
  expect(closed).toHaveBeenCalledTimes(1)
  await destroy()
})
