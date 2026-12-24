import { render, type JSX } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast, ToastRegion, Toaster, createToastQueue, useToast } from '../src/toast.js'

const disposers: Array<() => void> = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose()
  vi.clearAllTimers()
  vi.useRealTimers()
  document.body.replaceChildren()
})

function mount(view: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  const dispose = render(view, container)
  disposers.push(dispose)
  flush()
  return {
    container,
    unmount: () => {
      dispose()
      const idx = disposers.indexOf(dispose)
      if (idx >= 0) disposers.splice(idx, 1)
    },
  }
}

describe('Solid Toast and ToastRegion defect regressions', () => {
  it('auto-dismisses when duration > 0, restarts on duration change, uses latest onClose, and stops on unmount', () => {
    const first = vi.fn()
    const second = vi.fn()
    const [duration, setDuration] = createSignal(1000)
    const [onClose, setOnClose] = createSignal<() => void>(() => first)
    const { unmount } = mount(() => <Toast duration={duration()} onClose={onClose()} title="Saving" />)

    vi.advanceTimersByTime(500)
    expect(first).not.toHaveBeenCalled()

    setDuration(2000)
    setOnClose(() => second)
    flush()

    vi.advanceTimersByTime(1999)
    expect(first).not.toHaveBeenCalled()
    expect(second).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()

    unmount()

    const third = vi.fn()
    const secondMount = mount(() => <Toast duration={1500} onClose={third} title="Will unmount" />)
    vi.advanceTimersByTime(500)
    secondMount.unmount()
    vi.runAllTimers()
    expect(third).not.toHaveBeenCalled()
  })

  it('pauses countdown independently on hover, focus, and hidden page, and calls onClose at most once', () => {
    const onClose = vi.fn()
    const hiddenGetter = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)

    try {
      const { container } = mount(() => (
        <ToastRegion>
          <Toast closeable duration={1000} onClose={onClose} title="Saved">
            Body
          </Toast>
        </ToastRegion>
      ))
      const toast = container.querySelector<HTMLElement>('.toast')!
      const closeButton = toast.querySelector<HTMLButtonElement>('.toast-close')!

      vi.advanceTimersByTime(400)
      toast.dispatchEvent(new Event('pointerenter'))
      expect(toast.hasAttribute('data-paused')).toBe(true)

      closeButton.focus()
      toast.dispatchEvent(new Event('pointerleave'))
      expect(toast.hasAttribute('data-paused')).toBe(true)
      vi.advanceTimersByTime(5000)
      expect(onClose).not.toHaveBeenCalled()

      hiddenGetter.mockReturnValue(true)
      document.dispatchEvent(new Event('visibilitychange'))
      closeButton.blur()
      expect(toast.hasAttribute('data-paused')).toBe(true)
      vi.advanceTimersByTime(5000)
      expect(onClose).not.toHaveBeenCalled()

      hiddenGetter.mockReturnValue(false)
      document.dispatchEvent(new Event('visibilitychange'))
      expect(toast.hasAttribute('data-paused')).toBe(false)
      vi.advanceTimersByTime(599)
      expect(onClose).not.toHaveBeenCalled()

      closeButton.click()
      closeButton.click()
      vi.advanceTimersByTime(5000)
      expect(onClose).toHaveBeenCalledOnce()
    } finally {
      hiddenGetter.mockRestore()
    }
  })

  it('keeps omitted duration and zero duration persistent without progress bar', () => {
    const onClose = vi.fn()
    const { container } = mount(() => (
      <>
        <Toast onClose={onClose} title="Omitted duration" />
        <Toast duration={0} onClose={onClose} title="Zero duration" />
      </>
    ))
    vi.runAllTimers()
    expect(onClose).not.toHaveBeenCalled()
    expect(container.querySelector('.toast-progress')).toBeNull()
  })
})

describe('Solid Toaster, createToastQueue, and useToast', () => {
  it('renders queued toasts added outside Solid, enforces maxVisible, auto-dismisses after 5000ms, and supports update/dismiss/clear', () => {
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const id1 = queue.add({
      title: 'First',
      description: 'Queued before mount',
      color: 'primary',
      action: <button type="button" class="undo">Undo</button>,
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    const { container } = mount(() => <Toaster queue={queue} placement="top-right" label="App alerts" />)

    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(container.querySelectorAll('.toast')).toHaveLength(2)
    expect(container.querySelector('.undo')?.textContent).toBe('Undo')

    const firstNode = container.querySelector<HTMLElement>('.toast')!
    queue.update(id1, { title: 'First updated' })
    flush()
    expect(container.querySelector('.toast')).toBe(firstNode)
    expect(container.querySelector('.toast-title')?.textContent).toBe('First updated')

    vi.advanceTimersByTime(4999)
    expect(onFirstClose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    flush()
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    flush()
    expect(Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)).toEqual(['Third'])

    queue.clear()
    flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
  })

  it('updates a single toast in place for promise() and rethrows rejections to callers', async () => {
    const queue = createToastQueue()
    const { container } = mount(() => <Toaster queue={queue} />)

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>((resolve) => { resolveSave = resolve })
    const trackedSave = queue.promise(savePromise, {
      loading: 'Saving draft...',
      success: (val) => ({ title: `Saved ${val}`, description: 'All synced' }),
      error: 'Could not save',
    })
    flush()
    const toastNode = container.querySelector<HTMLElement>('.toast')!
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saving draft...')

    vi.advanceTimersByTime(10000)
    expect(container.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Syllabus')
    await expect(trackedSave).resolves.toBe('Syllabus')
    flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast')).toBe(toastNode)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saved Syllabus')
    expect(container.querySelector('.toast-description')?.textContent).toBe('All synced')
    expect(toastNode.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)

    const failure = new Error('Server 500')
    let rejectDelete!: (reason: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedDelete = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: (err) => `Failed: ${(err as Error).message}`,
    })
    flush()

    rejectDelete(failure)
    await expect(trackedDelete).rejects.toBe(failure)
    flush()
    expect(container.querySelector('.toast-title')?.textContent).toBe('Failed: Server 500')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
  })

  it('moves focus to the next toast close button or restores previous focus when closing a focused toast', () => {
    const queue = createToastQueue()
    function Demo() {
      const toast = useToast()
      return (
        <button
          type="button"
          class="launch"
          onClick={() => {
            toast.add({ title: 'First', duration: 0 })
            toast.add({ title: 'Second', duration: 0 })
          }}
        >
          Notify
        </button>
      )
    }

    const { container } = mount(() => (
      <Toaster queue={queue}>
        <Demo />
      </Toaster>
    ))

    const launch = container.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    launch.click()
    flush()

    const closes = container.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    flush()
    const remainingClose = container.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
  })

  it('renders the empty server snapshot when initialized without browser globals and reconciles on client render', () => {
    const queue = createToastQueue()
    queue.add({ title: 'Client toast', duration: 0 })
    expect(queue.getServerSnapshot().visible).toHaveLength(0)

    const { container } = mount(() => <Toaster queue={queue} />)
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Client toast')
  })
})
