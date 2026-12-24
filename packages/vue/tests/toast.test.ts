import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Toast from '../src/Toast.vue'
import Toaster from '../src/Toaster.vue'
import { createToastQueue, useToast } from '../src/toast.js'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function mountToast(props: Record<string, unknown> = {}) {
  const container = document.createElement('div')
  document.body.append(container)
  const closed = vi.fn()
  const app = createApp({
    render: () => h(Toast, { ...props, onClose: closed }, { default: () => 'Saved' }),
  })
  app.mount(container)
  return {
    container,
    toast: container.querySelector<HTMLElement>('.toast')!,
    closed,
    unmount: () => { app.unmount(); container.remove() },
  }
}

it('auto-closes once after duration elapses and stays persistent when duration is omitted', async () => {
  vi.useFakeTimers()
  const persistent = mountToast()
  await nextTick()
  vi.advanceTimersByTime(60_000)
  expect(persistent.closed).not.toHaveBeenCalled()
  persistent.unmount()

  const timed = mountToast({ duration: 3000, closeable: true })
  await nextTick()
  vi.advanceTimersByTime(2999)
  expect(timed.closed).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(timed.closed).toHaveBeenCalledTimes(1)
  timed.container.querySelector<HTMLButtonElement>('.toast-close')!.click()
  expect(timed.closed).toHaveBeenCalledTimes(1)
  timed.unmount()
})

it('pauses countdown on hover, focus, and hidden page, and cleans up on unmount', async () => {
  vi.useFakeTimers()
  const { toast, closed, unmount } = mountToast({ duration: 4000, closeable: true })
  await nextTick()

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

  unmount()
  vi.advanceTimersByTime(10_000)
  expect(closed).not.toHaveBeenCalled()
})

it('cancels the timer when manually dismissed so close is emitted only once', async () => {
  vi.useFakeTimers()
  const { container, closed, unmount } = mountToast({ duration: 2000, closeable: true })
  await nextTick()
  container.querySelector<HTMLButtonElement>('.toast-close')!.click()
  expect(closed).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(5000)
  expect(closed).toHaveBeenCalledTimes(1)
  unmount()
})

describe('Vue Toaster, createToastQueue, and useToast', () => {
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

  it('renders queued toasts, enforces maxVisible, supports in-place updates and reactive content, and auto-dismisses', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const liveCount = ref(1)

    const id1 = queue.add({
      title: 'First',
      description: () => `Count: ${liveCount.value}`,
      color: 'primary',
      action: () => h('button', { type: 'button', class: 'undo' }, 'Undo'),
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({
      render: () => h(Toaster, { queue, placement: 'top-right', label: 'App alerts' }),
    })
    app.mount(container)
    await nextTick()

    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(container.querySelectorAll('.toast')).toHaveLength(2)
    expect(container.querySelector('.undo')?.textContent).toBe('Undo')
    expect(container.querySelector('.toast-description')?.textContent).toBe('Count: 1')

    // Reactive ref edited in place updates toast content without going stale.
    liveCount.value = 2
    await nextTick()
    expect(container.querySelector('.toast-description')?.textContent).toBe('Count: 2')

    // In-place queue.update updates title and resets timer when duration is re-applied.
    vi.advanceTimersByTime(3000)
    queue.update(id1, { title: 'First updated', duration: 5000 })
    await nextTick()
    expect(container.querySelector('.toast-title')?.textContent).toBe('First updated')

    vi.advanceTimersByTime(4999)
    await nextTick()
    expect(onFirstClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    await nextTick()
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    await nextTick()
    expect(Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)).toEqual(['Third'])

    queue.clear()
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
    app.unmount()
  })

  it('updates a single toast in place for promise() and rethrows rejections to callers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    const queue = createToastQueue()
    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({ render: () => h(Toaster, { queue }) })
    app.mount(container)
    await nextTick()

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>((resolve) => { resolveSave = resolve })
    const trackedSave = queue.promise(savePromise, {
      loading: 'Saving draft...',
      success: (val) => ({ title: `Saved ${val}`, description: 'All synced' }),
      error: 'Could not save',
    })
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saving draft...')

    vi.advanceTimersByTime(10_000)
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Syllabus')
    await expect(trackedSave).resolves.toBe('Syllabus')
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saved Syllabus')
    expect(container.querySelector('.toast-description')?.textContent).toBe('All synced')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)

    const failure = new Error('Server 500')
    let rejectDelete!: (reason: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedDelete = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: (err) => `Failed: ${(err as Error).message}`,
    })
    await nextTick()

    rejectDelete(failure)
    await expect(trackedDelete).rejects.toBe(failure)
    await nextTick()
    expect(container.querySelector('.toast-title')?.textContent).toBe('Failed: Server 500')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
    app.unmount()
  })

  it('provides queue via useToast() and moves focus to the next toast close button or previous element', async () => {
    const queue = createToastQueue()
    const Demo = defineComponent({
      setup() {
        const toast = useToast()
        return () => h('button', {
          type: 'button',
          class: 'launch',
          onClick: () => {
            toast.add({ title: 'First', duration: 0 })
            toast.add({ title: 'Second', duration: 0 })
          },
        }, 'Notify')
      },
    })

    const container = document.createElement('div')
    document.body.append(container)
    const app = createApp({
      render: () => h(Toaster, { queue }, { default: () => h(Demo) }),
    })
    app.mount(container)
    await nextTick()

    const launch = container.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    launch.click()
    await nextTick()

    const closes = container.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    await nextTick()
    const remainingClose = container.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    await nextTick()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
    app.unmount()
  })

  it('hydrates Toaster without mismatch when queue already has client items', async () => {
    const queue = createToastQueue()
    queue.add({ title: 'Client toast', duration: 0 })

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const host = document.createElement('div')
    document.body.append(host)

    const createRoot = () => createSSRApp({
      render: () => h(Toaster, { queue }),
    })

    const html = await renderToString(createRoot())
    host.innerHTML = html
    expect(host.querySelectorAll('.toast')).toHaveLength(0)

    const hydrated = createRoot()
    hydrated.mount(host)
    await nextTick()

    expect(warnSpy).not.toHaveBeenCalled()
    expect(host.querySelectorAll('.toast')).toHaveLength(1)
    expect(host.querySelector('.toast-title')?.textContent).toBe('Client toast')
    hydrated.unmount()
  })
})
