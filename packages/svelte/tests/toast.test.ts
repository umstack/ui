import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Toast from '../src/Toast.svelte'
import Toaster from '../src/Toaster.svelte'
import { createToastQueue } from '../src/toast.js'
import ToasterHarness from './ToasterHarness.svelte'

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

describe('Svelte Toaster, createToastQueue, and useToast', () => {
  let restorePopover = () => {}

  beforeEach(() => {
    const openPopovers = new WeakSet<Element>()
    const origMatches = Element.prototype.matches
    const origShow = HTMLElement.prototype.showPopover
    const origHide = HTMLElement.prototype.hidePopover

    Object.defineProperty(Element.prototype, 'matches', {
      configurable: true,
      writable: true,
      value(this: Element, selector: string) {
        if (selector === ':popover-open') return openPopovers.has(this)
        return origMatches.call(this, selector)
      },
    })
    HTMLElement.prototype.showPopover = function () {
      openPopovers.add(this)
      this.style.display = 'block'
    }
    HTMLElement.prototype.hidePopover = function () {
      openPopovers.delete(this)
      this.style.display = ''
    }

    restorePopover = () => {
      Element.prototype.matches = origMatches
      HTMLElement.prototype.showPopover = origShow
      HTMLElement.prototype.hidePopover = origHide
    }
  })

  afterEach(() => {
    restorePopover()
  })

  it('renders queued toasts, enforces maxVisible, supports in-place updates and reactive snippets, and auto-dismisses', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()

    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(ToasterHarness, {
      target: container,
      props: { queue, placement: 'top-right', label: 'App alerts' },
    })
    flushSync()

    const id1 = app.addReactiveToast(onFirstClose)
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })
    flushSync()

    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(container.querySelectorAll('.toast')).toHaveLength(2)
    expect(container.querySelector('.undo')?.textContent).toBe('Undo')
    expect(container.querySelector('.toast-description')?.textContent).toBe('Count: 1')

    // Reactive $state edited in place updates snippet content without going stale.
    app.setLiveCount(2)
    flushSync()
    expect(container.querySelector('.toast-description')?.textContent).toBe('Count: 2')

    // In-place queue.update updates title and resets timer when duration is re-applied.
    vi.advanceTimersByTime(3000)
    queue.update(id1, { title: 'First updated', duration: 5000 })
    flushSync()
    expect(container.querySelector('.toast-title')?.textContent).toBe('First updated')

    vi.advanceTimersByTime(4999)
    flushSync()
    expect(onFirstClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    flushSync()
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    flushSync()
    expect(Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)).toEqual(['Third'])

    queue.clear()
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
    await unmount(app)
  })

  it('updates a single toast in place for promise() and rethrows rejections to callers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    const queue = createToastQueue()
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Toaster, { target: container, props: { queue } })
    flushSync()

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>((resolve) => { resolveSave = resolve })
    const trackedSave = queue.promise(savePromise, {
      loading: 'Saving draft...',
      success: (val) => ({ title: `Saved ${val}`, description: 'All synced' }),
      error: 'Could not save',
    })
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saving draft...')

    vi.advanceTimersByTime(10_000)
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Syllabus')
    await expect(trackedSave).resolves.toBe('Syllabus')
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saved Syllabus')
    expect(container.querySelector('.toast-description')?.textContent).toBe('All synced')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)

    const failure = new Error('Server 500')
    let rejectDelete!: (reason: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedDelete = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: (err) => `Failed: ${(err as Error).message}`,
    })
    flushSync()

    rejectDelete(failure)
    await expect(trackedDelete).rejects.toBe(failure)
    flushSync()
    expect(container.querySelector('.toast-title')?.textContent).toBe('Failed: Server 500')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
    await unmount(app)
  })

  it('provides queue via useToast() and moves focus to the next toast close button or previous element', async () => {
    const queue = createToastQueue()
    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(ToasterHarness, { target: container, props: { queue, showDemo: true } })
    flushSync()

    const launch = container.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    launch.click()
    flushSync()

    const closes = container.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    flushSync()
    const remainingClose = container.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    flushSync()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
    await unmount(app)
  })

  it('renders pre-queued toasts safely after client mount', async () => {
    const queue = createToastQueue()
    queue.add({ title: 'Pre-queued toast', duration: 0 })

    const container = document.createElement('div')
    document.body.append(container)
    const app = mount(Toaster, { target: container, props: { queue } })
    flushSync()

    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Pre-queued toast')
    await unmount(app)
  })
})
