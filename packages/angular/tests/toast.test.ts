import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UmToast, UmToastRegion, UmToaster, createToastQueue, injectToast } from '../dist/toast.js'

const cleanups: Array<() => void> = []

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})

afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  vi.clearAllTimers()
  vi.useRealTimers()
  document.body.replaceChildren()
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  app.tick()
  let destroyed = false
  const destroy = () => {
    if (destroyed) return
    destroyed = true
    ref.destroy()
    app.destroy()
  }
  cleanups.push(destroy)
  return { app, host, ref, destroy }
}

describe('Angular UmToast and UmToastRegion defect regressions', () => {
  it('auto-dismisses when duration > 0, restarts on duration change, and stops on destroy', async () => {
    const onClose = vi.fn()
    class Host {
      duration = signal(1000)
      onClose = onClose
    }
    Component({
      standalone: true,
      imports: [UmToast],
      template: `<um-toast [duration]="duration()" (close)="onClose()">Saving</um-toast>`,
    })(Host)

    const { app, ref, destroy } = await render(Host)

    vi.advanceTimersByTime(500)
    expect(onClose).not.toHaveBeenCalled()

    ref.instance.duration.set(2000)
    app.tick()

    vi.advanceTimersByTime(1999)
    expect(onClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onClose).toHaveBeenCalledOnce()

    destroy()

    const onClose2 = vi.fn()
    class Host2 {
      onClose = onClose2
    }
    Component({
      standalone: true,
      imports: [UmToast],
      template: `<um-toast [duration]="1500" (close)="onClose()">Will unmount</um-toast>`,
    })(Host2)

    const second = await render(Host2)
    vi.advanceTimersByTime(500)
    second.destroy()
    vi.runAllTimers()
    expect(onClose2).not.toHaveBeenCalled()
  })

  it('pauses countdown independently on hover, focus, and hidden page, and emits close at most once', async () => {
    const onClose = vi.fn()
    const hiddenGetter = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)

    class Host {
      onClose = onClose
    }
    Component({
      standalone: true,
      imports: [UmToastRegion, UmToast],
      template: `
        <um-toast-region>
          <um-toast [closeable]="true" [duration]="1000" (close)="onClose()">
            <strong title>Saved</strong>
            Body
          </um-toast>
        </um-toast-region>
      `,
    })(Host)

    try {
      const { host } = await render(Host)
      const toast = host.querySelector<HTMLElement>('.toast')!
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

  it('keeps omitted duration and zero duration persistent without progress bar', async () => {
    const onClose = vi.fn()
    class Host {
      onClose = onClose
    }
    Component({
      standalone: true,
      imports: [UmToast],
      template: `
        <um-toast (close)="onClose()">Omitted</um-toast>
        <um-toast [duration]="0" (close)="onClose()">Zero</um-toast>
      `,
    })(Host)

    const { host } = await render(Host)
    vi.runAllTimers()
    expect(onClose).not.toHaveBeenCalled()
    expect(host.querySelector('.toast-progress')).toBeNull()
  })
})

describe('Angular UmToaster, createToastQueue, and injectToast', () => {
  it('renders queued toasts added outside Angular, enforces maxVisible, auto-dismisses after 5000ms, and supports update/dismiss/clear', async () => {
    const queue = createToastQueue({ maxVisible: 2 })
    const onFirstClose = vi.fn()
    const id1 = queue.add({
      title: 'First',
      description: 'Queued before mount',
      color: 'primary',
      action: 'Undo',
      onClose: onFirstClose,
    })
    const id2 = queue.add({ title: 'Second', duration: 0 })
    const id3 = queue.add({ title: 'Third', duration: 0 })

    class Host {
      queue = queue
    }
    Component({
      standalone: true,
      imports: [UmToaster],
      template: `<um-toaster [queue]="queue" placement="top-right" label="App alerts" />`,
    })(Host)

    const { app, host } = await render(Host)
    app.tick()

    const region = host.querySelector<HTMLElement>('.toast-region')!
    expect(region.getAttribute('role')).toBe('region')
    expect(region.getAttribute('aria-label')).toBe('App alerts')
    expect(host.querySelectorAll('.toast')).toHaveLength(2)
    expect(host.querySelector('.toast-action')?.textContent?.trim()).toBe('Undo')

    const firstNode = host.querySelector<HTMLElement>('.toast')!
    queue.update(id1, { title: 'First updated' })
    app.tick()
    expect(host.querySelector('.toast')).toBe(firstNode)
    expect(host.querySelector('.toast-title')?.textContent?.trim()).toBe('First updated')

    vi.advanceTimersByTime(4999)
    expect(onFirstClose).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    app.tick()
    expect(onFirstClose).toHaveBeenCalledOnce()

    const titles = Array.from(host.querySelectorAll('.toast-title')).map((n) => n.textContent?.trim())
    expect(titles).toEqual(['Second', 'Third'])

    queue.dismiss(id2)
    app.tick()
    expect(Array.from(host.querySelectorAll('.toast-title')).map((n) => n.textContent?.trim())).toEqual(['Third'])

    queue.clear()
    app.tick()
    expect(host.querySelectorAll('.toast')).toHaveLength(0)
    expect(id3).toBeTruthy()
  })

  it('updates a single toast in place for promise() and rethrows rejections to callers', async () => {
    const queue = createToastQueue()
    class Host {
      queue = queue
    }
    Component({
      standalone: true,
      imports: [UmToaster],
      template: `<um-toaster [queue]="queue" />`,
    })(Host)

    const { app, host } = await render(Host)

    let resolveSave!: (value: string) => void
    const savePromise = new Promise<string>((resolve) => { resolveSave = resolve })
    const trackedSave = queue.promise(savePromise, {
      loading: 'Saving draft...',
      success: (val) => ({ title: `Saved ${val}`, description: 'All synced' }),
      error: 'Could not save',
    })
    app.tick()

    const toastNode = host.querySelector<HTMLElement>('.toast')!
    expect(host.querySelectorAll('.toast')).toHaveLength(1)
    expect(host.querySelector('.toast-title')?.textContent?.trim()).toBe('Saving draft...')

    vi.advanceTimersByTime(10000)
    expect(host.querySelectorAll('.toast')).toHaveLength(1)

    resolveSave('Syllabus')
    await expect(trackedSave).resolves.toBe('Syllabus')
    app.tick()
    expect(host.querySelectorAll('.toast')).toHaveLength(1)
    expect(host.querySelector('.toast')).toBe(toastNode)
    expect(host.querySelector('.toast-title')?.textContent?.trim()).toBe('Saved Syllabus')
    expect(host.querySelector('.toast-description')?.textContent?.trim()).toBe('All synced')
    expect(toastNode.dataset.color).toBe('success')

    vi.advanceTimersByTime(5000)
    app.tick()
    expect(host.querySelectorAll('.toast')).toHaveLength(0)

    const failure = new Error('Server 500')
    let rejectDelete!: (reason: unknown) => void
    const deletePromise = new Promise<void>((_, reject) => { rejectDelete = reject })
    const trackedDelete = queue.promise(deletePromise, {
      loading: 'Deleting...',
      success: 'Deleted',
      error: (err) => `Failed: ${(err as Error).message}`,
    })
    app.tick()

    rejectDelete(failure)
    await expect(trackedDelete).rejects.toBe(failure)
    app.tick()
    expect(host.querySelector('.toast-title')?.textContent?.trim()).toBe('Failed: Server 500')
    expect(host.querySelector<HTMLElement>('.toast')?.dataset.color).toBe('danger')
  })

  it('moves focus to the next toast close button or restores previous focus when closing a focused toast', async () => {
    const queue = createToastQueue()
    class Demo {
      private readonly toast = injectToast()
      notify() {
        this.toast.add({ title: 'First', duration: 0 })
        this.toast.add({ title: 'Second', duration: 0 })
      }
    }
    Component({
      selector: 'app-demo',
      standalone: true,
      template: `<button type="button" class="launch" (click)="notify()">Notify</button>`,
    })(Demo)

    class Host {
      queue = queue
    }
    Component({
      standalone: true,
      imports: [UmToaster, Demo],
      template: `<um-toaster [queue]="queue"><app-demo /></um-toaster>`,
    })(Host)

    const { app, host } = await render(Host)
    const launch = host.querySelector<HTMLButtonElement>('.launch')!
    launch.focus()
    launch.click()
    app.tick()

    const closes = host.querySelectorAll<HTMLButtonElement>('.toast-close')
    expect(closes).toHaveLength(2)

    closes[0]!.focus()
    expect(document.activeElement).toBe(closes[0])

    closes[0]!.click()
    app.tick()
    const remainingClose = host.querySelector<HTMLButtonElement>('.toast-close')!
    expect(document.activeElement).toBe(remainingClose)

    remainingClose.click()
    app.tick()
    expect(host.querySelectorAll('.toast')).toHaveLength(0)
    expect(document.activeElement).toBe(launch)
  })
})
