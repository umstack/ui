import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, expect, it } from 'vitest'
import Dropdown from '../src/Dropdown.vue'
import DropdownItem from '../src/DropdownItem.vue'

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

async function mountDropdown(controlled = true) {
  const container = document.createElement('div')
  document.body.append(container)
  const open = ref(false)
  const chosen: string[] = []
  const app = createApp({
    render: () => h(
      Dropdown,
      controlled
        ? { open: open.value, 'onUpdate:open': (v: boolean | undefined) => { open.value = Boolean(v) } }
        : {},
      {
        trigger: () => 'Actions',
        default: () => [
          h(DropdownItem, { disabled: true, onClick: () => chosen.push('disabled') }, () => 'Disabled'),
          h(DropdownItem, { onClick: () => chosen.push('edit') }, () => 'Edit'),
          h(DropdownItem, { onClick: () => chosen.push('delete') }, () => 'Delete'),
        ],
      },
    ),
  })
  app.mount(container)
  await nextTick()
  const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
  const menu = container.querySelector<HTMLElement>('.dropdown')!
  const items = [...menu.querySelectorAll<HTMLButtonElement>('.dropdown-item')]
  return { container, trigger, menu, items, open, chosen, unmount: () => { app.unmount(); container.remove() } }
}

it('removes menu items from tab order and supports Arrow/Home/End/Escape navigation and focus return', async () => {
  const { trigger, menu, items, open, chosen, unmount } = await mountDropdown(true)

  // Menu items must not be tab stops.
  expect(items.map(item => item.tabIndex)).toEqual([-1, -1, -1])

  // Opening via trigger click focuses the first enabled item (skipping disabled item 0).
  trigger.click()
  await nextTick()
  expect(open.value).toBe(true)
  expect(document.activeElement).toBe(items[1])

  // ArrowDown moves to Delete, wraps back to Edit.
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[1])

  // ArrowUp wraps to Delete; Home/End jump to first/last enabled item.
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[1])
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
  expect(document.activeElement).toBe(items[2])

  // Escape closes and returns focus to trigger.
  menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
  await nextTick()
  expect(open.value).toBe(false)
  expect(document.activeElement).toBe(trigger)

  // Trigger ArrowDown opens and focuses first enabled item; choosing an item closes & restores focus.
  trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  await nextTick()
  expect(open.value).toBe(true)
  expect(document.activeElement).toBe(items[1])

  items[1]!.click()
  await nextTick()
  expect(chosen).toEqual(['edit'])
  expect(open.value).toBe(false)
  expect(document.activeElement).toBe(trigger)

  unmount()
})

it('uses native auto popover when uncontrolled and closes on item selection', async () => {
  const { trigger, menu, items, chosen, unmount } = await mountDropdown(false)
  expect(menu.getAttribute('popover')).toBe('auto')
  expect(trigger.getAttribute('popovertarget')).toBe(menu.id)

  menu.showPopover()
  await nextTick()
  expect(document.activeElement).toBe(items[1])

  items[2]!.click()
  await nextTick()
  expect(chosen).toEqual(['delete'])
  expect(menu.matches(':popover-open')).toBe(false)
  expect(document.activeElement).toBe(trigger)

  unmount()
})
