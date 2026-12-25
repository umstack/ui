import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pressEscape, requestNativeClose, stubNativeDialog, type NativeDialogStub } from './support/native-dialog.js'
import { ConfirmPopoverController } from '../confirm-popover.js'
import { DialogController, type DialogOptions } from '../dialog.js'
import { createOverlayQueue } from '../overlay-queue.js'

let native: NativeDialogStub
const connections: AbortController[] = []

beforeEach(() => { native = stubNativeDialog() })
afterEach(() => {
  for (const connection of connections.splice(0)) connection.abort()
  document.body.replaceChildren()
  native.restore()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** A dialog whose owner accepts every request, like an uncontrolled component. */
function mount(id: string, initial: Partial<DialogOptions> = {}, content = '<button class="inside">Action</button>') {
  const dialog = document.createElement('dialog')
  dialog.innerHTML = `<header class="modal-header">Title</header><button class="move" data-dialog-move>Move</button>${content}`
  document.body.append(dialog)
  const abort = new AbortController()
  connections.push(abort)
  const controller = new DialogController(dialog, id)
  controller.connect(abort.signal)
  const requests: string[] = []
  let options: DialogOptions = {
    open: false,
    headingSelector: '.modal-header',
    initialFocus: '.inside',
    onRequestOpen: () => update({ open: true }),
    onRequestClose: reason => { requests.push(reason); update({ open: false }) },
    ...initial,
  }
  const update = (next: Partial<DialogOptions> = {}) => {
    options = { ...options, ...next }
    controller.update(options)
  }
  update()
  return { dialog, controller, abort, requests, update, inside: () => dialog.querySelector<HTMLElement>('.inside')! }
}

function command(dialog: HTMLDialogElement, name: string) {
  return dialog.dispatchEvent(Object.assign(new Event('command', { cancelable: true }), { command: name, source: null }))
}

describe('a modal dialog without any new option', () => {
  it('leaves Escape to the browser, so an open native popover or list inside closes first', () => {
    const { dialog, update } = mount('plain')
    update({ open: true })
    const key = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.activeElement!.dispatchEvent(key)
    expect(key.defaultPrevented).toBe(false)
    expect(dialog.open).toBe(true)
  })

  it('stays open for the Escape that cancels a text composition', () => {
    const { dialog, update } = mount('compose')
    update({ open: true })
    pressEscape({ isComposing: true })
    expect(dialog.open).toBe(true)
    pressEscape()
    expect(dialog.open).toBe(false)
  })

  it('adds no inline style or attribute to the page', () => {
    document.documentElement.style.overflow = 'clip'
    const { update } = mount('page')
    update({ open: true })
    expect(document.documentElement.getAttributeNames()).toEqual(['style'])
    expect(document.documentElement.style.cssText).toBe('overflow: clip;')
    document.documentElement.removeAttribute('style')
  })

  it('ignores the cancel event of a file field inside it', () => {
    const { dialog, requests, update } = mount('file', {}, '<input class="inside" type="file">')
    update({ open: true })
    dialog.querySelector('input')!.dispatchEvent(new Event('cancel', { bubbles: true }))
    expect(requests).toEqual([])
    expect(dialog.open).toBe(true)
  })
})

describe('nested parts', () => {
  it('closes one dialog per Escape and returns focus step by step', () => {
    const outer = mount('outer')
    const inner = mount('inner')
    outer.update({ open: true })
    inner.update({ open: true })
    pressEscape()
    expect([outer.dialog.open, inner.dialog.open]).toEqual([true, false])
    expect(document.activeElement).toBe(outer.inside())
    pressEscape()
    expect(outer.dialog.open).toBe(false)
  })

  it.each([['the Escape key', pressEscape], ['the Android back gesture', requestNativeClose]] as const)(
    'gives %s to a confirm bubble inside before the dialog', (_name, close) => {
      const { dialog, requests, update } = mount('host', {}, '<div class="confirm-popover-root"><span class="confirm-popover-trigger"><button class="inside">Delete</button></span></div>')
      const bubble = new ConfirmPopoverController(dialog.querySelector('.confirm-popover-root')!, () => ({}))
      bubble.connect()
      connections[0]!.signal.addEventListener('abort', () => bubble.disconnect())
      update({ open: true })
      dialog.querySelector<HTMLElement>('.inside')!.click()
      const panel = dialog.querySelector<HTMLElement>('.confirm-popover')!
      expect(panel.hidden).toBe(false)

      close()
      expect(panel.hidden).toBe(true)
      expect(requests).toEqual([])
      expect(dialog.open).toBe(true)
      close()
      expect(dialog.open).toBe(false)
    })
})

describe('a dialog that does not block the page', () => {
  it('closes on Escape only while focus is inside, and returns focus', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const { dialog, update } = mount('panel', { modal: false })
    update({ open: true })
    expect(dialog.getAttribute('aria-modal')).toBe('false')

    opener.focus()
    expect(pressEscape().defaultPrevented).toBe(false)
    expect(dialog.open).toBe(true)

    dialog.querySelector<HTMLElement>('.inside')!.focus()
    pressEscape({ isComposing: true })
    expect(dialog.open).toBe(true)
    pressEscape()
    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('leaves Escape to an open popover inside it', () => {
    const { dialog, update } = mount('panel-popover', { modal: false }, '<button class="inside">A</button><div popover id="pop"></div>')
    update({ open: true })
    const popover = dialog.querySelector('#pop')
    const query = vi.spyOn(dialog, 'querySelector')
    query.mockImplementation(selector => selector.includes(':popover-open') ? popover : null)
    pressEscape()
    expect(dialog.open).toBe(true)
    query.mockRestore()
    pressEscape()
    expect(dialog.open).toBe(false)
  })

  it('does not keep Tab inside, and leaves Escape to a modal dialog above it', () => {
    const panel = mount('below', { modal: false })
    panel.update({ open: true })
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    document.activeElement!.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(false)

    const modal = mount('above')
    modal.update({ open: true })
    pressEscape()
    expect([panel.dialog.open, modal.dialog.open]).toEqual([true, false])
  })
})

describe('queued dialogs', () => {
  it('keeps two dialogs apart when their renderers gave them the same id', () => {
    const queue = createOverlayQueue()
    const first = mount('r0', { queue })
    const second = mount('r0', { queue })
    first.update({ open: true })
    second.update({ open: true })
    expect([first.dialog.open, second.dialog.open]).toEqual([true, false])
    first.update({ open: false })
    expect([first.dialog.open, second.dialog.open]).toEqual([false, true])
  })

  it('opens the next dialog when the open one or a waiting one is removed', () => {
    const queue = createOverlayQueue()
    const [first, second, third] = ['a', 'b', 'c'].map(id => mount(id, { queue }))
    for (const item of [first!, second!, third!]) item.update({ open: true })
    second!.abort.abort()
    first!.abort.abort()
    expect([first!.dialog.open, second!.dialog.open, third!.dialog.open]).toEqual([false, false, true])
  })

  it('waits its turn after a show-modal command and gives up its place after a close command', () => {
    const queue = createOverlayQueue()
    const first = mount('first', { queue })
    const second = mount('second', { queue })
    first.update({ open: true })
    expect(command(second.dialog, 'show-modal')).toBe(false)
    expect(second.dialog.open).toBe(false)
    command(second.dialog, 'show-modal')
    expect(queue.getSnapshot().queued).toHaveLength(1)

    command(second.dialog, 'close')
    expect(second.requests).toEqual(['action'])
    first.update({ open: false })
    expect(second.dialog.open).toBe(false)
  })

  it('sends a dialog that the browser opened before scripts ran to the queue', () => {
    const queue = createOverlayQueue()
    const first = mount('running', { queue })
    first.update({ open: true })
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.showModal()
    const abort = new AbortController()
    connections.push(abort)
    const controller = new DialogController(dialog, 'early')
    controller.connect(abort.signal)
    const options: DialogOptions = { open: false, queue, onRequestOpen: () => controller.update({ ...options, open: true }) }
    controller.update(options)
    expect(dialog.open).toBe(false)
    first.update({ open: false })
    expect(dialog.open).toBe(true)
  })
})

describe('a dialog that can be moved', () => {
  /** A 400 by 300 dialog in the middle of a 1000 by 800 window, with a 50 pixel header. */
  function layout(dialog: HTMLDialogElement, controller: DialogController) {
    vi.stubGlobal('innerWidth', 1000)
    vi.stubGlobal('innerHeight', 800)
    const rect = (height: number) => () => new DOMRect(300 + controller.position.x, 250 + controller.position.y, 400, height)
    dialog.getBoundingClientRect = rect(300)
    dialog.querySelector<HTMLElement>('.modal-header')!.getBoundingClientRect = rect(50)
  }
  function drag(target: Element, x: number, y: number, pointerType = 'mouse') {
    const init = { bubbles: true, button: 0, isPrimary: true, pointerId: 1, pointerType }
    target.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: 400, clientY: 260 }))
    document.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: 400 + x, clientY: 260 + y }))
    document.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX: 400 + x, clientY: 260 + y }))
  }
  const key = (target: Element, name: string, shiftKey = false) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }))

  it.each([
    ['left and up', -5000, -5000, { x: -604, y: -250 }],
    ['right and down', 5000, 5000, { x: 604, y: 500 }],
  ])('keeps its header within reach when dragged far %s', (_name, x, y, expected) => {
    const { dialog, controller, update } = mount('far', { movable: true })
    layout(dialog, controller)
    update({ open: true })
    drag(dialog.querySelector('.modal-header')!, x, y)
    expect(controller.position).toEqual(expected)
  })

  it('comes back into view when the window gets smaller', () => {
    const { dialog, controller, update } = mount('resize', { movable: true })
    layout(dialog, controller)
    update({ open: true })
    drag(dialog.querySelector('.modal-header')!, 5000, 5000)
    vi.stubGlobal('innerWidth', 800)
    vi.stubGlobal('innerHeight', 600)
    window.dispatchEvent(new Event('resize'))
    expect(controller.position).toEqual({ x: 404, y: 300 })
  })

  it('leaves the heading out of the tab order and moves with the keyboard from its own button', () => {
    const { dialog, controller, update } = mount('keys', { movable: true })
    layout(dialog, controller)
    update({ open: true })
    const heading = dialog.querySelector('.modal-header')!
    expect(heading.hasAttribute('tabindex')).toBe(false)
    expect(heading.hasAttribute('aria-roledescription')).toBe(false)

    const move = dialog.querySelector('.move')!
    key(move, 'ArrowRight')
    key(move, 'ArrowDown', true)
    expect(controller.position).toEqual({ x: 16, y: 48 })
    expect(dialog.style.getPropertyValue('--dialog-x')).toBe('16px')
    key(move, 'Home')
    expect(controller.position).toEqual({ x: 0, y: 0 })
  })

  it('moves to each side and back with single clicks, for people who cannot drag', () => {
    const { dialog, controller, update } = mount('clicks', { movable: true })
    layout(dialog, controller)
    update({ open: true })
    const move = dialog.querySelector<HTMLElement>('.move')!
    const places = [1, 2, 3].map(() => { move.click(); return controller.position.x })
    expect(places).toEqual([-284, 284, 0])
  })

  it('stays in place on a phone, where the dialog fills the width', () => {
    const { dialog, controller, update } = mount('phone', { movable: true })
    layout(dialog, controller)
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    update({ open: true })
    drag(dialog.querySelector('.modal-header')!, 100, 100, 'touch')
    key(dialog.querySelector('.move')!, 'ArrowRight')
    expect(controller.position).toEqual({ x: 0, y: 0 })
  })

  it('returns to its place after closing', () => {
    const { dialog, controller, update } = mount('reopen', { movable: true })
    layout(dialog, controller)
    update({ open: true })
    drag(dialog.querySelector('.modal-header')!, 60, 40)
    expect(controller.position).toEqual({ x: 60, y: 40 })
    update({ open: false })
    expect(controller.position).toEqual({ x: 0, y: 0 })
    expect(dialog.style.getPropertyValue('--dialog-x')).toBe('')
  })
})
