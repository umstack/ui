import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll, vi } from 'vitest'
import { UmToastRegion, UmToast, UmToaster, createToastQueue, defaultToastQueue } from '../elements/um-toast.js'

beforeEach(() => vi.useFakeTimers())
afterEach(() => { defaultToastQueue.clear(); document.body.replaceChildren(); vi.useRealTimers(); vi.restoreAllMocks() })

beforeAll(() => {
  // jsdom has no top layer. Real pointer reachability is covered by Chromium.
  Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value: vi.fn() })
  Object.defineProperty(HTMLElement.prototype, 'hidePopover', { configurable: true, value: vi.fn() })
  if (!customElements.get('um-toast-region')) {
    customElements.define('um-toast-region', UmToastRegion)
  }
  if (!customElements.get('um-toast')) {
    customElements.define('um-toast', UmToast)
  }
  if (!customElements.get('um-toaster')) {
    customElements.define('um-toaster', UmToaster)
  }
})
afterAll(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'showPopover')
  Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover')
})

describe('UmToastRegion', () => {
  it('adds notifications inside the region and preserves them across reconnects and host appends', async () => {
    const region = document.createElement('um-toast-region') as UmToastRegion
    document.body.append(region)
    const toast = region.addToast({ title: 'Saved', duration: 0 })
    const wrapper = region.querySelector('.toast-region')!
    expect(toast.parentElement).toBe(wrapper)
    expect(toast.querySelector('button')!.type).toBe('button')
    region.remove()
    const extra = document.createElement('um-toast')
    region.append(extra)
    document.body.append(region)
    await Promise.resolve()
    expect(region.querySelector('.toast-region')).toBe(wrapper)
    expect(wrapper.contains(toast)).toBe(true)
    expect(wrapper.contains(extra)).toBe(true)
    region.setAttribute('label', 'Updates')
    expect(wrapper.getAttribute('aria-label')).toBe('Updates')
  })
  it('renders toast region with aria-live', () => {
    const el = document.createElement('um-toast-region') as UmToastRegion
    document.body.appendChild(el)

    const wrapper = el.querySelector('.toast-region') as HTMLElement
    expect(wrapper).toBeTruthy()
    expect(wrapper.getAttribute('aria-live')).toBe('polite')

    el.remove()
  })

  it('sets placement data attribute', () => {
    const el = document.createElement('um-toast-region') as UmToastRegion
    el.setAttribute('placement', 'top-right')
    document.body.appendChild(el)

    const wrapper = el.querySelector('.toast-region') as HTMLElement
    expect(wrapper.dataset.placement).toBe('top-right')

    el.remove()
  })
})

describe('UmToast', () => {
  it('removes itself on timeout, restarts when duration changes, and emits once', () => {
    const toast = document.createElement('um-toast') as UmToast
    toast.setAttribute('duration', '1000')
    const dismiss = vi.fn()
    toast.addEventListener('um-dismiss', dismiss)
    document.body.append(toast)
    vi.advanceTimersByTime(500)
    toast.setAttribute('duration', '2000')
    vi.advanceTimersByTime(1999)
    expect(toast.isConnected).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.isConnected).toBe(false)
    expect(dismiss).toHaveBeenCalledOnce()
    expect(dismiss.mock.calls[0]![0].detail.reason).toBe('timeout')
    vi.runAllTimers()
    expect(dismiss).toHaveBeenCalledOnce()
  })

  it('pauses independently for hover, focus, visibility, and disconnection', () => {
    const toast = document.createElement('um-toast') as UmToast
    toast.setAttribute('duration', '1000')
    toast.setAttribute('closeable', '')
    document.body.append(toast)
    const node = toast.querySelector<HTMLElement>('.toast')!
    vi.advanceTimersByTime(300)
    node.dispatchEvent(new Event('pointerenter'))
    toast.querySelector('button')!.focus()
    node.dispatchEvent(new Event('pointerleave'))
    vi.advanceTimersByTime(5000)
    expect(toast.isConnected).toBe(true)
    toast.querySelector('button')!.blur()
    vi.advanceTimersByTime(200)
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    vi.advanceTimersByTime(5000)
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    toast.remove()
    vi.advanceTimersByTime(5000)
    document.body.append(toast)
    expect(toast.querySelector('.toast')).toBe(node)
    vi.advanceTimersByTime(499)
    expect(toast.isConnected).toBe(true)
    vi.advanceTimersByTime(1)
    expect(toast.isConnected).toBe(false)
  })

  it('keeps focused controls during updates and permits the owner to cancel removal', () => {
    const form = document.createElement('form')
    const trigger = document.createElement('button')
    trigger.type = 'button'
    const toast = document.createElement('um-toast') as UmToast
    toast.setAttribute('closeable', '')
    form.append(trigger, toast)
    document.body.append(form)
    const submit = vi.fn(event => event.preventDefault())
    form.addEventListener('submit', submit)
    trigger.focus()
    const close = toast.querySelector('button')!
    close.focus()
    toast.setAttribute('title', 'Updated')
    expect(document.activeElement).toBe(close)
    const cancel = (event: Event) => event.preventDefault()
    toast.addEventListener('um-dismiss', cancel)
    close.click()
    vi.advanceTimersByTime(10000)
    expect(toast.isConnected).toBe(true)
    expect(submit).not.toHaveBeenCalled()
    toast.removeEventListener('um-dismiss', cancel)
    close.click()
    expect(toast.isConnected).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })
  it('renders toast with role alert', () => {
    const el = document.createElement('um-toast') as UmToast
    el.setAttribute('title', 'Success')
    document.body.appendChild(el)

    const toast = el.querySelector('.toast') as HTMLElement
    expect(toast).toBeTruthy()
    expect(toast.getAttribute('role')).toBe('alert')

    el.remove()
  })

  it('renders title and description', () => {
    const el = document.createElement('um-toast') as UmToast
    el.setAttribute('title', 'Done')
    el.setAttribute('description', 'Task complete')
    document.body.appendChild(el)

    const title = el.querySelector('.toast-title') as HTMLElement
    expect(title.textContent).toBe('Done')
    const desc = el.querySelector('.toast-description') as HTMLElement
    expect(desc.textContent).toBe('Task complete')

    el.remove()
  })

  it('sets color data attribute', () => {
    const el = document.createElement('um-toast') as UmToast
    el.setAttribute('color', 'success')
    document.body.appendChild(el)

    const toast = el.querySelector('.toast') as HTMLElement
    expect(toast.dataset.color).toBe('success')

    el.remove()
  })

  it('renders close button when closeable', () => {
    const el = document.createElement('um-toast') as UmToast
    el.setAttribute('closeable', '')
    document.body.appendChild(el)

    const close = el.querySelector('.toast-close') as HTMLElement
    expect(close).toBeTruthy()
    expect(close.getAttribute('aria-label')).toBe('Dismiss')

    el.remove()
  })

  it('does not render close button when not closeable', () => {
    const el = document.createElement('um-toast') as UmToast
    document.body.appendChild(el)

    const close = el.querySelector('.toast-close') as HTMLElement
    expect(close).toBeNull()
  })
})

describe('UmToaster, createToastQueue, and defaultToastQueue', () => {
  it('renders queued toasts, promotes waiting items by maxVisible, restarts timer and progress on timerRevision, and sets text safely', () => {
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const actionBtn = document.createElement('button')
    actionBtn.type = 'button'
    actionBtn.className = 'undo'
    actionBtn.textContent = 'Undo'

    const id1 = queue.add({
      title: '<b>First</b>',
      description: '<img src=x onerror=alert(1)>',
      color: 'primary',
      action: actionBtn,
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    const toaster = document.createElement('um-toaster') as UmToaster
    toaster.queue = queue
    toaster.setAttribute('placement', 'top-right')
    toaster.setAttribute('label', 'App alerts')
    document.body.append(toaster)

    const region = toaster.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(region.dataset.placement).toBe('top-right')
    expect(toaster.querySelectorAll('.toast')).toHaveLength(2)

    // Text content is never parsed as HTML.
    expect(toaster.querySelector('.toast-title')?.textContent).toBe('<b>First</b>')
    expect(toaster.querySelector('.toast-title b')).toBeNull()
    expect(toaster.querySelector('.toast-description')?.textContent).toBe('<img src=x onerror=alert(1)>')
    expect(toaster.querySelector('.toast-description img')).toBeNull()
    expect(toaster.querySelector('.undo')).toBe(actionBtn)

    // Re-applying the same duration bumps timerRevision, restarting both timer and progress node.
    const firstToastEl = toaster.querySelector<HTMLElement>('.toast')!
    const initialProgress = firstToastEl.querySelector('.toast-progress')!
    vi.advanceTimersByTime(3000)
    queue.update(id1, { title: 'First updated', duration: 5000 })
    expect(toaster.querySelector('.toast')).toBe(firstToastEl)
    expect(firstToastEl.querySelector('.toast-title')?.textContent).toBe('First updated')
    const restartedProgress = firstToastEl.querySelector('.toast-progress')!
    expect(restartedProgress).not.toBe(initialProgress)

    vi.advanceTimersByTime(4999)
    expect(onFirstClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onFirstClose).toHaveBeenCalledOnce()

    // Waiting toast is promoted in FIFO order.
    const titles = Array.from(toaster.querySelectorAll('.toast-title')).map(n => n.textContent)
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    expect(Array.from(toaster.querySelectorAll('.toast-title')).map(n => n.textContent)).toEqual(['Third'])

    queue.clear()
    expect(toaster.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
  })

  it('tracks promise() in place without swallowing rejections', async () => {
    const queue = createToastQueue()
    const toaster = document.createElement('um-toaster') as UmToaster
    toaster.queue = queue
    document.body.append(toaster)

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>(resolve => { resolveSave = resolve })
    const tracked = queue.promise(savePromise, {
      loading: 'Saving...',
      success: val => ({ title: `Saved ${val}`, description: 'Synced' }),
      error: 'Failed',
    })

    expect(toaster.querySelectorAll('.toast')).toHaveLength(1)
    expect(toaster.querySelector('.toast-title')?.textContent).toBe('Saving...')
    vi.advanceTimersByTime(10_000)
    expect(toaster.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Draft')
    await expect(tracked).resolves.toBe('Draft')
    await Promise.resolve()

    const toastEl = toaster.querySelector<HTMLElement>('.toast')!
    expect(toastEl.querySelector('.toast-title')?.textContent).toBe('Saved Draft')
    expect(toastEl.querySelector('.toast-description')?.textContent).toBe('Synced')
    expect(toastEl.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    expect(toaster.querySelectorAll('.toast')).toHaveLength(0)

    const boom = new Error('500')
    let rejectDelete!: (err: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedErr = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: err => `Error: ${(err as Error).message}`,
    })
    rejectDelete(boom)
    await expect(trackedErr).rejects.toBe(boom)
    await Promise.resolve()

    expect(toaster.querySelector('.toast-title')?.textContent).toBe('Error: 500')
    expect(toaster.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
  })

  it('moves focus to the next close button or back to the previously focused element on dismiss', () => {
    const queue = createToastQueue()
    const trigger = document.createElement('button')
    trigger.type = 'button'
    trigger.textContent = 'Notify'
    const toaster = document.createElement('um-toaster') as UmToaster
    toaster.queue = queue
    document.body.append(trigger, toaster)

    trigger.focus()
    queue.add({ title: 'First', duration: 0 })
    queue.add({ title: 'Second', duration: 0 })

    const closes = toaster.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    const remainingClose = toaster.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    expect(toaster.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(trigger)
  })

  it('does not take focus from a field the user moved to before the toast expired', () => {
    const queue = createToastQueue()
    const toaster = document.createElement('um-toaster') as UmToaster
    toaster.queue = queue
    const field = document.createElement('input')
    document.body.append(toaster, field)
    queue.add({ title: 'Expiring', duration: 1000 })
    queue.add({ title: 'Persistent', duration: 0 })

    const close = toaster.querySelector<HTMLButtonElement>('.toast-close')!
    close.focus()
    // Clicking the page background blurs the toast without a related target.
    close.blur()
    field.focus()
    vi.advanceTimersByTime(1000)
    expect(toaster.querySelectorAll('.toast')).toHaveLength(1)
    expect(document.activeElement).toBe(field)
  })

  it('handles disconnect/reconnect cleanly and supports defaultToastQueue and queue swapping', () => {
    const toaster = document.createElement('um-toaster') as UmToaster
    document.body.append(toaster)
    expect(toaster.queue).toBe(defaultToastQueue)

    defaultToastQueue.add({ title: 'Default item', duration: 1000 })
    expect(toaster.querySelector('.toast-title')?.textContent).toBe('Default item')

    vi.advanceTimersByTime(400)
    toaster.remove()
    // Disconnected toaster pauses timers and does not react to timers while detached.
    vi.advanceTimersByTime(5000)
    expect(defaultToastQueue.getSnapshot().visible).toHaveLength(1)

    document.body.append(toaster)
    vi.advanceTimersByTime(599)
    expect(toaster.querySelectorAll('.toast')).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(toaster.querySelectorAll('.toast')).toHaveLength(0)

    const other = createToastQueue()
    other.add({ title: 'Swapped', duration: 0 })
    toaster.queue = other
    expect(toaster.querySelector('.toast-title')?.textContent).toBe('Swapped')
    defaultToastQueue.add({ title: 'Ignored old queue', duration: 0 })
    expect(toaster.querySelectorAll('.toast')).toHaveLength(1)
  })
})
