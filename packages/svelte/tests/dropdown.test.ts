import { flushSync, mount, unmount } from 'svelte'
import { afterEach, beforeEach, expect, it } from 'vitest'
import Harness from './DropdownHarness.svelte'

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

it('removes menu items from tab order and supports Arrow/Home/End/Escape navigation and focus return', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const chosen: string[] = []
  const app = mount(Harness, { target: container, props: { controlled: true, onChoose: (id) => chosen.push(id) } })
  flushSync()

  const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
  const menu = container.querySelector<HTMLElement>('.dropdown')!
  const items = [...menu.querySelectorAll<HTMLButtonElement>('.dropdown-item')]

  expect(items.map(item => item.tabIndex)).toEqual([-1, -1, -1])

  trigger.click()
  flushSync()
  expect(menu.matches(':popover-open')).toBe(true)
  expect(document.activeElement).toBe(items[1])

  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[1])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[1])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])

  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  flushSync()
  expect(menu.matches(':popover-open')).toBe(false)
  expect(document.activeElement).toBe(trigger)

  trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  flushSync()
  expect(menu.matches(':popover-open')).toBe(true)
  expect(document.activeElement).toBe(items[1])

  items[1]!.click()
  flushSync()
  expect(chosen).toEqual(['edit'])
  expect(menu.matches(':popover-open')).toBe(false)
  expect(document.activeElement).toBe(trigger)

  await unmount(app)
})

it('uses native auto popover when uncontrolled and closes on item selection', async () => {
  const container = document.createElement('div')
  document.body.append(container)
  const chosen: string[] = []
  const app = mount(Harness, { target: container, props: { controlled: false, onChoose: (id) => chosen.push(id) } })
  flushSync()

  const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
  const menu = container.querySelector<HTMLElement>('.dropdown')!
  const items = [...menu.querySelectorAll<HTMLButtonElement>('.dropdown-item')]

  expect(menu.getAttribute('popover')).toBe('auto')
  expect(trigger.getAttribute('popovertarget')).toBe(menu.id)

  menu.showPopover()
  flushSync()
  expect(document.activeElement).toBe(items[1])

  items[2]!.click()
  flushSync()
  expect(chosen).toEqual(['delete'])
  expect(menu.matches(':popover-open')).toBe(false)
  expect(document.activeElement).toBe(trigger)

  await unmount(app)
})
