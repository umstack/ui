import { createRoot, on } from '@remix-run/component'
import type { Handle, RemixNode } from '@remix-run/component'
import { renderToString } from '@remix-run/component/server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toast, ToastRegion, Toaster, createToastQueue, useToast } from '../toast.js'

let root: ReturnType<typeof createRoot>
beforeAll(() => Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value(this: HTMLElement) { this.style.display = 'block' } }))
afterAll(() => Reflect.deleteProperty(HTMLElement.prototype, 'showPopover'))
beforeEach(() => vi.useFakeTimers())
afterEach(() => { root?.dispose(); document.body.replaceChildren(); vi.useRealTimers() })
function mount(node: RemixNode) {
  const container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  root.render(node)
  root.flush()
  return container
}

it('uses the current close callback, honors duration changes, and cleans up on disposal', () => {
  const first = vi.fn()
  const second = vi.fn()
  mount(<Toast duration={1000} onClose={first} />)
  vi.advanceTimersByTime(500)
  root.render(<Toast duration={2000} onClose={second} />)
  root.flush()
  vi.advanceTimersByTime(1999)
  expect(second).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
  root.render(<Toast duration={3000} onClose={second} />)
  root.flush()
  root.dispose()
  vi.runAllTimers()
  expect(second).toHaveBeenCalledOnce()
})

it('pauses on interaction and closes manually without submitting a form or repeating the callback', () => {
  const close = vi.fn()
  const container = mount(<form><ToastRegion><Toast setup={{ closeable: true }} duration={1000} onClose={close} title="Saved" /></ToastRegion></form>)
  expect(container.querySelector('[role="region"]')!.getAttribute('aria-label')).toBe('Notifications')
  const node = container.querySelector<HTMLElement>('.toast')!
  const button = node.querySelector('button')!
  vi.advanceTimersByTime(200)
  node.dispatchEvent(new Event('pointerenter'))
  button.focus()
  node.dispatchEvent(new Event('pointerleave'))
  vi.advanceTimersByTime(5000)
  expect(close).not.toHaveBeenCalled()
  expect(button.type).toBe('button')
  button.click()
  button.blur()
  vi.advanceTimersByTime(5000)
  expect(close).toHaveBeenCalledOnce()
})

it('keeps duration zero persistent and hides timeout progress', () => {
  const close = vi.fn()
  const container = mount(<Toast duration={0} onClose={close} />)
  vi.runAllTimers()
  expect(close).not.toHaveBeenCalled()
  expect(container.querySelector('.toast-progress')).toBeNull()
})

describe('Remix Toaster, createToastQueue, and useToast', () => {
  it('renders queued toasts, promotes waiting items by maxVisible, restarts timer and progress on timerRevision, and sets text safely', () => {
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const id1 = queue.add({
      title: '<b>First</b>',
      description: '<img src=x onerror=alert(1)>',
      color: 'primary',
      action: <button type="button" class="undo">Undo</button>,
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    const container = mount(<Toaster queue={queue} placement="top-right" label="App alerts" />)
    const region = container.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(region.dataset.placement).toBe('top-right')
    expect(container.querySelectorAll('.toast')).toHaveLength(2)
    expect(container.querySelector('.undo')?.textContent).toBe('Undo')

    // Text content is rendered as text, never HTML.
    expect(container.querySelector('.toast-title')?.textContent).toBe('<b>First</b>')
    expect(container.querySelector('.toast-title b')).toBeNull()
    expect(container.querySelector('.toast-description')?.textContent).toBe('<img src=x onerror=alert(1)>')
    expect(container.querySelector('.toast-description img')).toBeNull()

    // Re-applying same duration bumps timerRevision and restarts timer + progress node.
    const initialProgress = container.querySelector('.toast-progress')!
    vi.advanceTimersByTime(3000)
    queue.update(id1, { title: 'First updated', duration: 5000 })
    root.flush()
    expect(container.querySelector('.toast-title')?.textContent).toBe('First updated')
    expect(container.querySelector('.toast-progress')).not.toBe(initialProgress)

    vi.advanceTimersByTime(4999)
    root.flush()
    expect(onFirstClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    root.flush()
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(container.querySelectorAll('.toast-title')).map(n => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    root.flush()
    expect(Array.from(container.querySelectorAll('.toast-title')).map(n => n.textContent)).toEqual(['Third'])

    queue.clear()
    root.flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
  })

  it('tracks promise() in place and does not swallow rejections', async () => {
    const queue = createToastQueue()
    const container = mount(<Toaster queue={queue} />)

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>(resolve => { resolveSave = resolve })
    const tracked = queue.promise(savePromise, {
      loading: 'Saving...',
      success: val => ({ title: `Saved ${val}`, description: 'All synced' }),
      error: 'Could not save',
    })
    root.flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saving...')

    vi.advanceTimersByTime(10_000)
    root.flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Syllabus')
    await expect(tracked).resolves.toBe('Syllabus')
    await Promise.resolve()
    root.flush()
    expect(container.querySelector('.toast-title')?.textContent).toBe('Saved Syllabus')
    expect(container.querySelector('.toast-description')?.textContent).toBe('All synced')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    root.flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)

    const boom = new Error('Server 500')
    let rejectDelete!: (err: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedErr = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: err => `Failed: ${(err as Error).message}`,
    })
    root.flush()
    rejectDelete(boom)
    await expect(trackedErr).rejects.toBe(boom)
    await Promise.resolve()
    root.flush()
    expect(container.querySelector('.toast-title')?.textContent).toBe('Failed: Server 500')
    expect(container.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
  })

  it('provides queue via useToast(handle) and moves focus to the next close button or previous element', () => {
    const queue = createToastQueue()
    function Demo(handle: Handle) {
      const toast = useToast(handle)
      return () => (
        <button
          type="button"
          class="launch"
          mix={on('click', () => {
            toast.add({ title: 'First', duration: 0 })
            toast.add({ title: 'Second', duration: 0 })
          })}
        >
          Notify
        </button>
      )
    }

    const container = mount(
      <Toaster queue={queue}>
        <Demo />
      </Toaster>,
    )

    const launch = container.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    launch.click()
    root.flush()

    const closes = container.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    root.flush()
    const remainingClose = container.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    root.flush()
    expect(container.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
  })

  it('renders empty server snapshot during SSR without touching DOM and reconciles on client mount', async () => {
    const queue = createToastQueue()
    queue.add({ title: 'Client toast', duration: 0 })

    vi.stubGlobal('document', undefined)
    vi.stubGlobal('window', undefined)
    let html = ''
    try {
      html = await renderToString(<Toaster queue={queue} placement="top-right" label="Server alerts" />)
    } finally {
      vi.unstubAllGlobals()
    }

    expect(html).toContain('role="region"')
    expect(html).toContain('aria-label="Server alerts"')
    expect(html).not.toContain('Client toast')

    const container = mount(<Toaster queue={queue} placement="top-right" label="Server alerts" />)
    expect(container.querySelectorAll('.toast')).toHaveLength(1)
    expect(container.querySelector('.toast-title')?.textContent).toBe('Client toast')

    // Disposing unsubscribes cleanly and stops timers.
    root.dispose()
    queue.add({ title: 'After dispose', duration: 100 })
    vi.runAllTimers()
    expect(queue.getSnapshot().visible).toHaveLength(2)
  })
})
