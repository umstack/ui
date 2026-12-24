import { createApp, h, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Button from '../src/Button.vue'
import Dropdown from '../src/Dropdown.vue'
import DropdownItem from '../src/DropdownItem.vue'
import Popover from '../src/Popover.vue'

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

describe('Vue Dropdown and Popover defect regressions', () => {
  it('requests close on Escape and outside pointerdown for controlled Popover and disposes listeners on close and unmount', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const open = ref(true)
    const onUpdateOpen = vi.fn((next: boolean | undefined) => {
      if (next !== undefined) open.value = next
    })

    const app = createApp({
      render: () => h(
        Popover,
        { open: open.value, 'onUpdate:open': onUpdateOpen },
        {
          trigger: () => 'Details',
          default: () => h('p', { class: 'inside' }, 'Body'),
        },
      ),
    })
    app.mount(container)
    await nextTick()

    expect(onUpdateOpen).not.toHaveBeenCalled()
    const trigger = container.querySelector<HTMLElement>('.popover-trigger')!
    const inside = container.querySelector<HTMLElement>('.inside')!

    pointerDown(inside)
    pointerDown(trigger)
    expect(onUpdateOpen).not.toHaveBeenCalled()

    pressKey(inside, 'Escape')
    await nextTick()
    expect(onUpdateOpen).toHaveBeenCalledExactlyOnceWith(false)
    expect(open.value).toBe(false)

    // After closing, listeners must be disposed.
    onUpdateOpen.mockClear()
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onUpdateOpen).not.toHaveBeenCalled()

    // Reopen, test outside pointerdown dismissal.
    open.value = true
    await nextTick()
    pointerDown(document.body)
    await nextTick()
    expect(onUpdateOpen).toHaveBeenCalledExactlyOnceWith(false)
    expect(open.value).toBe(false)

    // Reopen, then unmount: must hide without emitting update:open(false) and dispose listeners.
    open.value = true
    await nextTick()
    onUpdateOpen.mockClear()
    const popover = container.querySelector<HTMLElement>('.popover')!
    app.unmount()
    expect(popover.matches(':popover-open')).toBe(false)
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onUpdateOpen).not.toHaveBeenCalled()
  })

  it('requests close on Escape and outside pointerdown for controlled Dropdown and disposes listeners on close and unmount', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const open = ref(true)
    const onUpdateOpen = vi.fn((next: boolean | undefined) => {
      if (next !== undefined) open.value = next
    })

    const app = createApp({
      render: () => h(
        Dropdown,
        { open: open.value, 'onUpdate:open': onUpdateOpen },
        {
          trigger: () => 'Actions',
          default: () => [
            h(DropdownItem, null, () => 'Edit'),
            h(DropdownItem, { danger: true }, () => 'Delete'),
          ],
        },
      ),
    })
    app.mount(container)
    await nextTick()

    expect(onUpdateOpen).not.toHaveBeenCalled()
    const trigger = container.querySelector<HTMLElement>('.dropdown-trigger')!
    const item = container.querySelector<HTMLElement>('.dropdown-item')!

    pointerDown(trigger)
    pointerDown(item)
    expect(onUpdateOpen).not.toHaveBeenCalled()

    // Escape pressed while focus is on trigger (outside menu) must still request close.
    trigger.focus()
    pressKey(trigger, 'Escape')
    await nextTick()
    expect(onUpdateOpen).toHaveBeenCalledExactlyOnceWith(false)
    expect(open.value).toBe(false)

    // Reopen and dismiss via outside pointerdown.
    open.value = true
    await nextTick()
    onUpdateOpen.mockClear()
    pointerDown(document.body)
    await nextTick()
    expect(onUpdateOpen).toHaveBeenCalledExactlyOnceWith(false)
    expect(open.value).toBe(false)

    // After close, further outside presses or Escape do nothing.
    onUpdateOpen.mockClear()
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onUpdateOpen).not.toHaveBeenCalled()

    // Reopen and unmount: must dispose without emitting update:open(false).
    open.value = true
    await nextTick()
    onUpdateOpen.mockClear()
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    app.unmount()
    expect(menu.matches(':popover-open')).toBe(false)
    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onUpdateOpen).not.toHaveBeenCalled()
  })

  it('maps Popover aria-haspopup for tooltip and alertdialog and omits trigger/aria-labelledby when no trigger slot is provided', async () => {
    const container = document.createElement('div')
    document.body.append(container)

    const app = createApp({
      render: () => h('div', [
        h(Popover, { role: 'tooltip' }, { trigger: () => 'Tip', default: () => 'Tooltip body' }),
        h(Popover, { role: 'alertdialog' }, { trigger: () => 'Alert', default: () => 'Alert body' }),
        h(Popover, null, { default: () => 'No trigger popover' }),
        h(Dropdown, null, { default: () => h(DropdownItem, null, () => 'Orphan item') }),
      ]),
    })
    app.mount(container)
    await nextTick()

    const popTriggers = container.querySelectorAll<HTMLButtonElement>('.popover-trigger')
    expect(popTriggers).toHaveLength(2)
    expect(popTriggers[0]!.hasAttribute('aria-haspopup')).toBe(false)
    expect(popTriggers[1]!.getAttribute('aria-haspopup')).toBe('dialog')

    expect(container.querySelector('.dropdown-trigger')).toBeNull()
    const dropdown = container.querySelector<HTMLElement>('.dropdown')!
    expect(dropdown.hasAttribute('aria-labelledby')).toBe(false)

    app.unmount()
  })

  it('avoids nested buttons for native button, umstack Button, and scoped slot props in Dropdown and Popover triggers', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const nativeClick = vi.fn()
    const buttonClick = vi.fn()
    const popOpen = ref(false)
    const onPopOpen = vi.fn((next: boolean | undefined) => { popOpen.value = Boolean(next) })

    const app = createApp({
      render: () => h('div', [
        h(Dropdown, null, {
          trigger: () => h('button', { id: 'authored-btn', type: 'button', class: 'authored', onClick: nativeClick }, 'Authored'),
          default: () => h(DropdownItem, null, () => 'Item'),
        }),
        h(Dropdown, null, {
          trigger: () => h(Button, { color: 'primary', onClick: buttonClick }, () => 'Primary Menu'),
          default: () => h(DropdownItem, null, () => 'Item'),
        }),
        h(Popover, { open: popOpen.value, 'onUpdate:open': onPopOpen }, {
          trigger: () => h(Button, null, () => 'Pop Button'),
          default: () => 'Pop body',
        }),
        h(Dropdown, null, {
          trigger: (slot: { props: Record<string, unknown> }) => h(Button, { ...slot.props, variant: 'bordered' }, () => 'Scoped Menu'),
          default: () => h(DropdownItem, null, () => 'Scoped Item'),
        }),
      ]),
    })
    app.mount(container)
    await nextTick()

    expect(container.querySelectorAll('button button')).toHaveLength(0)

    const menus = container.querySelectorAll<HTMLElement>('.dropdown')
    const authored = container.querySelector<HTMLButtonElement>('#authored-btn')!
    expect(authored.classList.contains('dropdown-trigger')).toBe(true)
    expect(authored.classList.contains('authored')).toBe(true)
    expect(authored.getAttribute('aria-haspopup')).toBe('menu')
    expect(authored.getAttribute('aria-expanded')).toBe('false')
    expect(menus[0]!.getAttribute('aria-labelledby')).toBe('authored-btn')
    authored.click()
    expect(nativeClick).toHaveBeenCalledOnce()

    const primaryBtn = container.querySelector<HTMLButtonElement>('button.btn[data-color="primary"]')!
    expect(primaryBtn.classList.contains('dropdown-trigger')).toBe(true)
    expect(primaryBtn.getAttribute('popovertarget')).toBe(menus[1]!.id)
    expect(menus[1]!.getAttribute('aria-labelledby')).toBe(primaryBtn.id)
    primaryBtn.click()
    expect(buttonClick).toHaveBeenCalledOnce()

    const popBtn = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    expect(popBtn.matches('button.btn.popover-trigger')).toBe(true)
    expect(popBtn.hasAttribute('popovertarget')).toBe(false)
    popBtn.click()
    await nextTick()
    expect(onPopOpen).toHaveBeenCalledExactlyOnceWith(true)

    const scopedBtn = container.querySelector<HTMLButtonElement>('button.btn[data-variant="bordered"]')!
    expect(scopedBtn.classList.contains('dropdown-trigger')).toBe(true)
    expect(scopedBtn.getAttribute('popovertarget')).toBe(menus[2]!.id)

    app.unmount()
  })

  it('defaults closeOnSelect to true and respects closeOnSelect={false}', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    const chosen: string[] = []

    const app = createApp({
      render: () => h('div', [
        h(Dropdown, null, {
          trigger: () => 'Default Close',
          default: () => h(DropdownItem, { onClick: () => chosen.push('default') }, () => 'Close Me'),
        }),
        h(Dropdown, { closeOnSelect: false }, {
          trigger: () => 'Stay Open',
          default: () => h(DropdownItem, { onClick: () => chosen.push('stay') }, () => 'Keep Open'),
        }),
      ]),
    })
    app.mount(container)
    await nextTick()

    const [defaultMenu, stayMenu] = container.querySelectorAll<HTMLElement>('.dropdown')
    const defaultItem = defaultMenu!.querySelector<HTMLButtonElement>('.dropdown-item')!
    const stayItem = stayMenu!.querySelector<HTMLButtonElement>('.dropdown-item')!

    defaultMenu!.showPopover()
    await nextTick()
    defaultItem.click()
    await nextTick()
    expect(defaultMenu!.matches(':popover-open')).toBe(false)

    stayMenu!.showPopover()
    await nextTick()
    stayItem.click()
    await nextTick()
    expect(stayMenu!.matches(':popover-open')).toBe(true)
    expect(chosen).toEqual(['default', 'stay'])

    app.unmount()
  })
})

it.each([['Dropdown', Dropdown], ['Popover', Popover]] as const)('renders %s trigger content from a parent render function or a conditional slot', async (_name, Overlay) => {
  const container = document.createElement('div')
  document.body.append(container)
  const label = ref('Open')
  const show = ref(true)
  const app = createApp({
    render: () => {
      const text = label.value
      return h(Overlay, null, show.value ? { trigger: () => h('button', text), default: () => 'Body' } : { default: () => 'Body' })
    },
  })
  app.mount(container)
  expect(container.querySelector('button')!.textContent).toBe('Open')
  label.value = 'Renamed'
  await nextTick()
  expect(container.querySelector('button')!.textContent).toBe('Renamed')
  show.value = false
  await nextTick()
  expect(container.querySelector('button')).toBeNull()
  show.value = true
  await nextTick()
  expect(container.querySelectorAll('button')).toHaveLength(1)
  app.unmount()
})
