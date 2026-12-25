import { afterEach, describe, expect, it, vi } from 'vitest'
import { DialogController } from '../dialog.js'
import {
  createOverlayQueue,
  getDialogQueue,
  getOverlayStack,
  isOverlayScrollLocked,
} from '../overlay-queue.js'

const connections: AbortController[] = []

afterEach(() => {
  for (const connection of connections.splice(0)) connection.abort()
  getDialogQueue(document).clear()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('data-um-scroll-locked')
  document.documentElement.style.overflow = ''
  document.documentElement.style.paddingInlineEnd = ''
})

function createDialog(id: string, html = '<header class="modal-header">Title</header><div class="modal-body"><button type="button" class="inner-btn">Action</button></div>') {
  const dialog = document.createElement('dialog')
  dialog.className = 'modal'
  dialog.innerHTML = html
  dialog.showModal = () => { dialog.open = true }
  dialog.show = () => { dialog.open = true }
  dialog.close = (value = '') => {
    dialog.returnValue = value
    dialog.open = false
  }
  document.body.append(dialog)
  const abort = new AbortController()
  connections.push(abort)
  const controller = new DialogController(dialog, id)
  controller.connect(abort.signal)
  return { dialog, controller, abort }
}

describe('createOverlayQueue', () => {
  it('activates the first entry immediately and queues subsequent entries in FIFO order', () => {
    const queue = createOverlayQueue()
    const order: string[] = []
    const listener = vi.fn()
    const unsubscribe = queue.subscribe(listener)

    expect(queue.enqueue({ id: 'first', activate: () => order.push('first') })).toBe(true)
    expect(queue.enqueue({ id: 'second', activate: () => order.push('second') })).toBe(false)
    expect(queue.enqueue({ id: 'third', activate: () => order.push('third') })).toBe(false)

    expect(order).toEqual(['first'])
    expect(queue.getSnapshot().active?.id).toBe('first')
    expect(queue.getSnapshot().queued.map(e => e.id)).toEqual(['second', 'third'])
    expect(listener).toHaveBeenCalledTimes(3)

    queue.release('first')
    expect(order).toEqual(['first', 'second'])
    expect(queue.getSnapshot().active?.id).toBe('second')

    queue.release('second')
    expect(order).toEqual(['first', 'second', 'third'])

    queue.release('third')
    expect(queue.getSnapshot().active).toBeUndefined()
    expect(queue.getSnapshot().queued).toEqual([])
    unsubscribe()
  })

  it('promotes high-priority queued entries ahead of normal entries without interrupting active', () => {
    const queue = createOverlayQueue()
    const activated: string[] = []

    queue.enqueue({ id: 'active', activate: () => activated.push('active') })
    queue.enqueue({ id: 'normal-1', priority: 'normal', activate: () => activated.push('normal-1') })
    queue.enqueue({ id: 'urgent-1', priority: 'high', activate: () => activated.push('urgent-1') })
    queue.enqueue({ id: 'urgent-2', priority: 'high', activate: () => activated.push('urgent-2') })

    expect(queue.getSnapshot().queued.map(e => e.id)).toEqual(['urgent-1', 'urgent-2', 'normal-1'])

    queue.release('active')
    expect(activated).toEqual(['active', 'urgent-1'])
    queue.release('urgent-1')
    expect(activated).toEqual(['active', 'urgent-1', 'urgent-2'])
    queue.release('urgent-2')
    expect(activated).toEqual(['active', 'urgent-1', 'urgent-2', 'normal-1'])
  })

  it('removes a queued entry without disturbing the active entry and clears cleanly', () => {
    const queue = createOverlayQueue()
    const deactivate = vi.fn()
    queue.enqueue({ id: 'a', deactivate })
    queue.enqueue({ id: 'b' })
    queue.enqueue({ id: 'c' })

    queue.release('b')
    expect(queue.has('b')).toBe(false)
    expect(queue.getSnapshot().queued.map(e => e.id)).toEqual(['c'])

    queue.clear()
    expect(deactivate).toHaveBeenCalledOnce()
    expect(queue.getSnapshot()).toEqual({ active: undefined, queued: [] })
    expect(queue.getServerSnapshot()).toEqual({ active: undefined, queued: [] })
  })
})

describe('DialogController queue, nesting, non-modal, movable, and scroll lock', () => {
  it('queues two dialogs so they never open at the same time and opens the second when the first closes', () => {
    const queue = createOverlayQueue()
    const first = createDialog('q1')
    const second = createDialog('q2')

    first.controller.update({ open: true, queue })
    second.controller.update({ open: true, queue })

    expect(first.dialog.open).toBe(true)
    expect(second.dialog.open).toBe(false)
    expect(queue.getSnapshot().active?.id).toBe('q1')
    expect(queue.getSnapshot().queued.map(e => e.id)).toEqual(['q2'])

    first.controller.update({ open: false, queue })
    expect(first.dialog.open).toBe(false)
    expect(second.dialog.open).toBe(true)
    expect(queue.getSnapshot().active?.id).toBe('q2')
  })

  it('promotes the next queued dialog when the active dialog unmounts while open', () => {
    const queue = createOverlayQueue()
    const first = createDialog('unmount-1')
    const second = createDialog('unmount-2')

    first.controller.update({ open: true, queue })
    second.controller.update({ open: true, queue })
    expect(first.dialog.open).toBe(true)
    expect(second.dialog.open).toBe(false)

    first.abort.abort()
    expect(first.dialog.open).toBe(false)
    expect(second.dialog.open).toBe(true)
  })

  it('enforces LIFO Escape order in nested overlays and restores focus step by step', () => {
    const outerTrigger = document.createElement('button')
    outerTrigger.textContent = 'Open outer'
    document.body.append(outerTrigger)
    outerTrigger.focus()

    const outer = createDialog('outer')
    let outerOpen = true
    const outerClose = vi.fn(() => {
      outerOpen = false
      outer.controller.update({ open: false, onRequestClose: outerClose })
    })
    outer.controller.update({ open: true, initialFocus: '.inner-btn', onRequestClose: outerClose })

    const innerTrigger = outer.dialog.querySelector<HTMLButtonElement>('.inner-btn')!
    expect(document.activeElement).toBe(innerTrigger)

    const inner = createDialog('inner')
    let innerOpen = true
    const innerClose = vi.fn(() => {
      innerOpen = false
      inner.controller.update({ open: false, onRequestClose: innerClose })
    })
    inner.controller.update({ open: true, initialFocus: '.inner-btn', onRequestClose: innerClose })

    expect(getOverlayStack(document).map(l => l.id)).toEqual(['outer', 'inner'])
    expect(isOverlayScrollLocked(document)).toBe(true)

    // First Escape closes only the inner dialog.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(innerClose).toHaveBeenCalledOnce()
    expect(outerClose).not.toHaveBeenCalled()
    expect(innerOpen).toBe(false)
    expect(outerOpen).toBe(true)
    expect(document.activeElement).toBe(innerTrigger)
    // Scroll lock remains active because outer modal is still open.
    expect(isOverlayScrollLocked(document)).toBe(true)

    // Second Escape closes the outer dialog and restores focus to outer trigger.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(outerClose).toHaveBeenCalledOnce()
    expect(outerOpen).toBe(false)
    expect(document.activeElement).toBe(outerTrigger)
    expect(isOverlayScrollLocked(document)).toBe(false)
    expect(document.documentElement.hasAttribute('data-um-scroll-locked')).toBe(false)
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('supports non-modal panels without scroll lock or focus trap, while still closing on Escape', () => {
    const { dialog, controller } = createDialog('side-panel')
    const showSpy = vi.spyOn(dialog, 'show')
    const showModalSpy = vi.spyOn(dialog, 'showModal')
    const onRequestClose = vi.fn()

    controller.update({ open: true, modal: false, onRequestClose })

    expect(showSpy).toHaveBeenCalledOnce()
    expect(showModalSpy).not.toHaveBeenCalled()
    expect(dialog.getAttribute('aria-modal')).toBe('false')
    expect(dialog.hasAttribute('data-non-modal')).toBe(true)
    expect(isOverlayScrollLocked(document)).toBe(false)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(onRequestClose).toHaveBeenCalledWith('escape', '')
  })

  it('moves a movable dialog with pointer drag and keyboard arrow keys, and resets on Home or close', () => {
    const { dialog, controller } = createDialog('movable-win')
    controller.update({ open: true, movable: true, headingSelector: '.modal-header' })

    const header = dialog.querySelector<HTMLElement>('.modal-header')!
    expect(dialog.hasAttribute('data-movable')).toBe(true)
    expect(header.getAttribute('tabindex')).toBe('0')

    // Pointer drag
    header.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 1, clientX: 100, clientY: 100, bubbles: true }))
    expect(dialog.dataset.dragging).toBe('true')
    document.dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, clientX: 160, clientY: 140, bubbles: true }))
    document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: 160, clientY: 140, bubbles: true }))
    expect(dialog.dataset.dragging).toBeUndefined()
    expect(controller.position).toEqual({ x: 60, y: 40 })
    expect(dialog.style.getPropertyValue('--dialog-x')).toBe('60px')
    expect(dialog.style.getPropertyValue('--dialog-y')).toBe('40px')

    // Keyboard movement (ArrowRight = +16, Shift+ArrowDown = +48)
    header.focus()
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    expect(controller.position).toEqual({ x: 76, y: 88 })

    // Home resets position
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(controller.position).toEqual({ x: 0, y: 0 })
    expect(dialog.style.getPropertyValue('--dialog-x')).toBe('')

    // Close also resets position
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
    expect(controller.position.x).toBe(-16)
    controller.update({ open: false, movable: true, headingSelector: '.modal-header' })
    expect(controller.position).toEqual({ x: 0, y: 0 })
  })

  it('releases scroll lock, overlay stack entry, and restores focus when unmounted while open', () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()

    const { dialog, controller, abort } = createDialog('unmount-cleanup')
    document.documentElement.style.overflow = 'auto'
    controller.update({ open: true, initialFocus: '.inner-btn' })
    expect(isOverlayScrollLocked(document)).toBe(true)
    expect(document.documentElement.hasAttribute('data-um-scroll-locked')).toBe(true)
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(getOverlayStack(document)).toHaveLength(1)

    abort.abort()
    expect(dialog.open).toBe(false)
    expect(isOverlayScrollLocked(document)).toBe(false)
    expect(document.documentElement.hasAttribute('data-um-scroll-locked')).toBe(false)
    expect(document.documentElement.style.overflow).toBe('auto')
    expect(getOverlayStack(document)).toHaveLength(0)
    expect(document.activeElement).toBe(trigger)
  })
})
