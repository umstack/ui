import { StrictMode, act, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast, ToastRegion, Toaster, createToastQueue, useToast } from '../src/toast.js'

const roots: Root[] = []

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})

afterEach(async () => {
  await act(async () => {
    for (const root of roots.splice(0)) root.unmount()
  })
  vi.clearAllTimers()
  vi.useRealTimers()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

function mount() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  return {
    container,
    render: (content: ReactNode) =>
      act(async () => {
        root.render(<StrictMode>{content}</StrictMode>)
      }),
    unmount: () =>
      act(async () => {
        root.unmount()
        const index = roots.indexOf(root)
        if (index >= 0) roots.splice(index, 1)
      }),
  }
}

describe('React Toast and ToastRegion defect regressions', () => {
  it('gives ToastRegion role="region" with default and custom accessible labels', async () => {
    const { container, render } = mount()
    await render(
      <ToastRegion>
        <Toast title="Saved">Your changes are safe.</Toast>
      </ToastRegion>,
    )
    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('Notifications')

    await render(
      <ToastRegion label="Course updates" placement="top-right">
        <Toast title="Saved">Your changes are safe.</Toast>
      </ToastRegion>,
    )
    expect(region.getAttribute('aria-label')).toBe('Course updates')
    expect(region.dataset.placement).toBe('top-right')
  })

  it('auto-dismisses when duration > 0, restarts on duration change, uses latest onClose, and stops on unmount', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { render, unmount } = mount()

    await render(<Toast duration={1000} onClose={first} title="Saving" />)
    await act(async () => { vi.advanceTimersByTime(500) })
    expect(first).not.toHaveBeenCalled()

    await render(<Toast duration={2000} onClose={second} title="Saving" />)
    await act(async () => { vi.advanceTimersByTime(1999) })
    expect(first).not.toHaveBeenCalled()
    expect(second).not.toHaveBeenCalled()

    await act(async () => { vi.advanceTimersByTime(1) })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()

    // A second toast unmounted before expiry must never fire onClose.
    const third = vi.fn()
    await render(<Toast key="next" duration={1500} onClose={third} title="Will unmount" />)
    await act(async () => { vi.advanceTimersByTime(500) })
    await unmount()
    await act(async () => { vi.runAllTimers() })
    expect(third).not.toHaveBeenCalled()
  })

  it('pauses countdown independently on hover, focus, and hidden page, and calls onClose at most once', async () => {
    const onClose = vi.fn()
    const { container, render } = mount()
    const hiddenGetter = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)

    try {
      await render(
        <Toast closeable duration={1000} onClose={onClose} title="Saved">
          Body
        </Toast>,
      )
      const toast = container.querySelector<HTMLElement>('.toast')!
      const closeButton = toast.querySelector<HTMLButtonElement>('.toast-close')!

      await act(async () => { vi.advanceTimersByTime(400) })
      toast.dispatchEvent(new Event('pointerenter'))
      expect(toast.hasAttribute('data-paused')).toBe(true)

      closeButton.focus()
      toast.dispatchEvent(new Event('pointerleave'))
      // Still paused by focus.
      expect(toast.hasAttribute('data-paused')).toBe(true)
      await act(async () => { vi.advanceTimersByTime(5000) })
      expect(onClose).not.toHaveBeenCalled()

      // Hidden page keeps it paused after blur.
      hiddenGetter.mockReturnValue(true)
      document.dispatchEvent(new Event('visibilitychange'))
      closeButton.blur()
      expect(toast.hasAttribute('data-paused')).toBe(true)
      await act(async () => { vi.advanceTimersByTime(5000) })
      expect(onClose).not.toHaveBeenCalled()

      // Unhide -> resumes remaining 600ms.
      hiddenGetter.mockReturnValue(false)
      document.dispatchEvent(new Event('visibilitychange'))
      expect(toast.hasAttribute('data-paused')).toBe(false)
      await act(async () => { vi.advanceTimersByTime(599) })
      expect(onClose).not.toHaveBeenCalled()

      // Manual close stops timer and calls onClose once.
      await act(async () => { closeButton.click() })
      await act(async () => { vi.advanceTimersByTime(5000) })
      expect(onClose).toHaveBeenCalledOnce()
    } finally {
      hiddenGetter.mockRestore()
    }
  })

  it('keeps omitted duration and zero duration persistent without progress bar', async () => {
    const onClose = vi.fn()
    const { container, render } = mount()
    await render(
      <>
        <Toast onClose={onClose} title="Omitted duration" />
        <Toast duration={0} onClose={onClose} title="Zero duration" />
      </>,
    )
    await act(async () => { vi.runAllTimers() })
    expect(onClose).not.toHaveBeenCalled()
    expect(container.querySelector('.toast-progress')).toBeNull()
  })
})

describe('React Toaster, createToastQueue, and useToast', () => {
  it('renders queued toasts added outside React, enforces maxVisible, auto-dismisses after 5000ms, and supports update/dismiss/clear', async () => {
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const id1 = queue.add({
      title: 'First',
      description: 'Queued before mount',
      color: 'primary',
      action: <button type="button" className="undo">Undo</button>,
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    const { container, render } = mount()
    await render(<Toaster queue={queue} placement="top-right" label="App alerts" />)

    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(container.querySelectorAll('.toast')).toHaveLength(2)
    expect(container.querySelector('.undo')?.textContent).toBe('Undo')

    await act(async () => {
      queue.update(id1, { title: 'First updated' })
    })
    expect(container.querySelector('.toast-title')?.textContent).toBe('First updated')

    // Default duration of 5000ms dismisses id1 and promotes id3 from waiting.
    await act(async () => { vi.advanceTimersByTime(4999) })
    expect(onFirstClose).not.toHaveBeenCalled()
    await act(async () => { vi.advanceTimersByTime(1) })
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    await act(async () => { queue.dismiss(id2) })
    expect(Array.from(container.querySelectorAll('.toast-title')).map((n) => n.textContent)).toEqual(['Third'])

    await act(async () => { queue.clear() })
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
  })

  it('updates a single toast in place for promise() and rethrows rejections to callers', async () => {
    const queue = createToastQueue()
    const { container, render } = mount()
    await render(<Toaster queue={queue} />)

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>((resolve) => { resolveSave = resolve })
    let trackedSave!: Promise<string>
    await act(async () => {
      trackedSave = queue.promise(savePromise, {
        loading: 'Saving draft...',
        success: (val) => ({ title: `Saved ${val}`, description: 'All synced' }),
        error: 'Could not save',
      })
    })
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saving draft...')
    // Loading toast does not auto-dismiss while pending.
    await act(async () => { vi.advanceTimersByTime(10000) })
    expect(container.querySelectorAll('.toast')).toHaveLength(1)

    await act(async () => {
      resolveSave('Syllabus')
      await expect(trackedSave).resolves.toBe('Syllabus')
    })
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saved Syllabus')
    expect(container.querySelector('.toast-description')?.textContent).toBe('All synced')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('success')

    // Now auto-dismisses after default 5000ms.
    await act(async () => { vi.advanceTimersByTime(5000) })
    expect(container.querySelectorAll('.toast')).toHaveLength(0)

    // Rejection updates toast to danger and still rejects caller promise.
    const failure = new Error('Server 500')
    let rejectDelete!: (reason: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    let trackedDelete!: Promise<void>
    await act(async () => {
      trackedDelete = queue.promise(deletePromise, {
        loading: 'Deleting...',
        success: 'Deleted',
        error: (err) => `Failed: ${(err as Error).message}`,
      })
    })

    await act(async () => {
      rejectDelete(failure)
      await expect(trackedDelete).rejects.toBe(failure)
    })
    expect(container.querySelector('.toast-title')?.textContent).toBe('Failed: Server 500')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
  })

  it('moves focus to the next toast close button or restores previous focus when closing a focused toast', async () => {
    const queue = createToastQueue()
    function Demo() {
      const toast = useToast()
      return (
        <button
          type="button"
          className="launch"
          onClick={() => {
            toast.add({ title: 'First', duration: 0 })
            toast.add({ title: 'Second', duration: 0 })
          }}
        >
          Notify
        </button>
      )
    }

    const { container, render } = mount()
    await render(
      <Toaster queue={queue}>
        <Demo />
      </Toaster>,
    )

    const launch = container.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    await act(async () => { launch.click() })

    const closes = container.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    // Focus first toast close button from launch button, then dismiss it.
    await act(async () => {
      closes[0]!.focus()
    })
    expect(document.activeElement).toBe(closes[0])

    await act(async () => {
      closes[0]!.click()
    })
    const remainingClose = container.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    // Dismissing the last focused toast restores focus back to the launch button.
    await act(async () => {
      remainingClose.click()
    })
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
  })

  it('does not take focus from a field the user moved to before the toast expired', async () => {
    const queue = createToastQueue()
    const { container, render } = mount()
    await render(<><input /><Toaster queue={queue} /></>)
    await act(async () => {
      queue.add({ title: 'Expiring', duration: 1000 })
      queue.add({ title: 'Persistent', duration: 0 })
    })
    const close = container.querySelector<HTMLButtonElement>('.toast-close')!
    const field = container.querySelector('input')!
    await act(async () => {
      close.focus()
      // Clicking the page background blurs the toast without a related target.
      close.blur()
      field.focus()
    })
    await act(async () => { vi.advanceTimersByTime(1000) })
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(document.activeElement).toBe(field)
  })

  it('hydrates Toaster without mismatch when queue already has client items', async () => {
    const queue = createToastQueue()
    queue.add({ title: 'Client toast', duration: 0 })

    const host = document.createElement('div')
    document.body.append(host)
    const onRecoverableError = vi.fn()
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    let hydrated: Root | undefined

    try {
      host.innerHTML = renderToString(<Toaster queue={queue} />)
      // Server snapshot renders an empty region.
      expect(host.querySelectorAll('.toast')).toHaveLength(0)

      await act(async () => {
        hydrated = hydrateRoot(
          host,
          <StrictMode>
            <Toaster queue={queue} />
          </StrictMode>,
          { onRecoverableError },
        )
      })
      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(errorSpy).not.toHaveBeenCalled()
      expect(host.querySelectorAll('.toast')).toHaveLength(1)
      expect(host.querySelector('.toast-title')?.textContent).toBe('Client toast')
    } finally {
      await act(async () => { hydrated?.unmount() })
      errorSpy.mockRestore()
      host.remove()
    }
  })
})
