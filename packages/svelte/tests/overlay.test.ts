import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import OverlayHarness from './OverlayHarness.svelte'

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
    if (openPopovers.has(this)) return
    openPopovers.add(this)
    this.style.display = 'block'
    const ev = new Event('toggle')
    Object.defineProperty(ev, 'newState', { value: 'open' })
    this.dispatchEvent(ev)
  }
  HTMLElement.prototype.hidePopover = function () {
    if (!openPopovers.has(this)) return
    openPopovers.delete(this)
    this.style.display = ''
    const ev = new Event('toggle')
    Object.defineProperty(ev, 'newState', { value: 'closed' })
    this.dispatchEvent(ev)
  }

  restorePopover = () => {
    Element.prototype.matches = origMatches
    HTMLElement.prototype.showPopover = origShow
    HTMLElement.prototype.hidePopover = origHide
  }
})

afterEach(() => {
  restorePopover()
  document.body.replaceChildren()
})

function pointerDown(node: Element) {
  node.dispatchEvent(new Event('pointerdown', { bubbles: true }))
}

function pressKey(node: Element, key: string) {
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

describe('Svelte Dropdown and Popover defect regressions', () => {
  it('requests close on Escape and outside pointerdown for controlled Popover, reports onOpenChange once per change, and disposes on close/unmount', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const onOpenChange = vi.fn()
    const app = mount(OverlayHarness, {
      target: container,
      props: { mode: 'controlled-popover', open: false, onOpenChange },
    })
    flushSync()

    const trigger = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    const popover = container.querySelector<HTMLElement>('.popover')!
    const inside = container.querySelector<HTMLElement>('.inside')!

    // Trigger click + toggle must report onOpenChange exactly once.
    trigger.click()
    flushSync()
    expect(popover.matches(':popover-open')).toBe(true)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)

    onOpenChange.mockClear()
    pointerDown(inside)
    pointerDown(trigger)
    expect(onOpenChange).not.toHaveBeenCalled()

    pressKey(inside, 'Escape')
    flushSync()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    // After close, listeners are disposed.
    onOpenChange.mockClear()
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()

    // Reopen via trigger click, dismiss via outside pointerdown.
    trigger.click()
    flushSync()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    onOpenChange.mockClear()

    pointerDown(document.body)
    flushSync()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    // Reopen programmatically (no onOpenChange) and unmount cleanly without firing onOpenChange.
    onOpenChange.mockClear()
    app.setOpen(true)
    flushSync()
    expect(popover.matches(':popover-open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()

    await unmount(app)
    expect(popover.matches(':popover-open')).toBe(false)
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('requests close on Escape and outside pointerdown for controlled Dropdown and disposes on close/unmount', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const onOpenChange = vi.fn()
    const app = mount(OverlayHarness, {
      target: container,
      props: { mode: 'controlled-dropdown', open: true, onOpenChange },
    })
    flushSync()

    expect(onOpenChange).not.toHaveBeenCalled()
    const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    const item = container.querySelector<HTMLElement>('.dropdown-item')!

    pointerDown(trigger)
    pointerDown(item)
    expect(onOpenChange).not.toHaveBeenCalled()

    // Escape pressed on trigger (outside menu) still closes controlled Dropdown.
    trigger.focus()
    pressKey(trigger, 'Escape')
    flushSync()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    // Reopen and dismiss on outside pointerdown.
    onOpenChange.mockClear()
    app.setOpen(true)
    flushSync()
    expect(onOpenChange).not.toHaveBeenCalled()

    pointerDown(document.body)
    flushSync()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    // Unmount while open disposes listeners without emitting onOpenChange(false).
    onOpenChange.mockClear()
    app.setOpen(true)
    flushSync()
    await unmount(app)
    expect(menu.matches(':popover-open')).toBe(false)
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('tracks aria-expanded on uncontrolled Popover', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const onOpenChange = vi.fn()
    const app = mount(OverlayHarness, {
      target: container,
      props: { mode: 'uncontrolled-popover', onOpenChange },
    })
    flushSync()

    const trigger = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    const popover = container.querySelector<HTMLElement>('.popover')!
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    popover.showPopover()
    flushSync()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(trigger.getAttribute('data-open')).toBe('true')
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)

    popover.hidePopover()
    flushSync()
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(onOpenChange).toHaveBeenLastCalledWith(false)

    await unmount(app)
  })

  it('avoids nested buttons when triggerAsChild passes trigger props to native button and umstack Button', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const onNativeClick = vi.fn()
    const onButtonClick = vi.fn()
    const onOpenChange = vi.fn()
    const app = mount(OverlayHarness, {
      target: container,
      props: { mode: 'nested-buttons', open: false, onNativeClick, onButtonClick, onOpenChange },
    })
    flushSync()

    expect(container.querySelectorAll('button button')).toHaveLength(0)

    const menus = container.querySelectorAll<HTMLElement>('.dropdown')
    const authored = container.querySelector<HTMLButtonElement>('#authored-btn')!
    expect(authored.classList.contains('dropdown-trigger')).toBe(true)
    expect(authored.classList.contains('authored')).toBe(true)
    expect(authored.getAttribute('aria-haspopup')).toBe('menu')
    expect(authored.getAttribute('aria-expanded')).toBe('false')
    expect(menus[0]!.getAttribute('aria-labelledby')).toBe('authored-btn')
    authored.click()
    expect(onNativeClick).toHaveBeenCalledOnce()

    const primaryBtn = container.querySelector<HTMLButtonElement>('button.btn[data-color="primary"]')!
    expect(primaryBtn.classList.contains('dropdown-trigger')).toBe(true)
    expect(primaryBtn.getAttribute('popovertarget')).toBe(menus[1]!.id)
    expect(menus[1]!.getAttribute('aria-labelledby')).toBe(primaryBtn.id)
    primaryBtn.click()
    expect(onButtonClick).toHaveBeenCalledOnce()

    const popBtn = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    expect(popBtn.matches('button.btn.popover-trigger')).toBe(true)
    expect(popBtn.hasAttribute('popovertarget')).toBe(false)
    popBtn.click()
    flushSync()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)

    await unmount(app)
  })

  it('defaults closeOnSelect to true and respects closeOnSelect={false}', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const chosen: string[] = []
    const app = mount(OverlayHarness, {
      target: container,
      props: { mode: 'close-on-select', onChoose: (id) => chosen.push(id) },
    })
    flushSync()

    const [defaultMenu, stayMenu] = container.querySelectorAll<HTMLElement>('.dropdown')
    const defaultItem = defaultMenu!.querySelector<HTMLButtonElement>('.dropdown-item')!
    const stayItem = stayMenu!.querySelector<HTMLButtonElement>('.dropdown-item')!

    defaultMenu!.showPopover()
    flushSync()
    defaultItem.click()
    flushSync()
    expect(defaultMenu!.matches(':popover-open')).toBe(false)

    stayMenu!.showPopover()
    flushSync()
    stayItem.click()
    flushSync()
    expect(stayMenu!.matches(':popover-open')).toBe(true)
    expect(chosen).toEqual(['default', 'stay'])

    await unmount(app)
  })
})
