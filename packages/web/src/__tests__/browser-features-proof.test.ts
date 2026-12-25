import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { connectCommandInvokerFallback } from '@umstack/core'
import { UmModal } from '../elements/um-modal.js'
import { UmDrawer } from '../elements/um-drawer.js'
import { UmPopover } from '../elements/um-popover.js'
import { UmDropdown, UmDropdownItem } from '../elements/um-dropdown.js'
import { UmSelect } from '../elements/um-select.js'
import { UmCopyButton } from '../elements/um-copy-button.js'
import { UmMoneyField } from '../elements/um-money-field.js'
import { UmSnippet } from '../elements/um-snippet.js'

const dialogProto = HTMLDialogElement.prototype
const htmlProto = HTMLElement.prototype
const origShowModal = Object.getOwnPropertyDescriptor(dialogProto, 'showModal')
const origClose = Object.getOwnPropertyDescriptor(dialogProto, 'close')
const origShowPopover = Object.getOwnPropertyDescriptor(htmlProto, 'showPopover')
const origHidePopover = Object.getOwnPropertyDescriptor(htmlProto, 'hidePopover')
const origMatches = Object.getOwnPropertyDescriptor(htmlProto, 'matches')
const nativeMatches = htmlProto.matches
const openPopovers = new WeakSet<HTMLElement>()

beforeAll(() => {
  Object.defineProperty(dialogProto, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true } })
  Object.defineProperty(dialogProto, 'close', {
    configurable: true,
    value(this: HTMLDialogElement, value = '') {
      if (!this.open) return
      this.returnValue = value
      this.open = false
      queueMicrotask(() => this.dispatchEvent(new Event('close')))
    },
  })
  Object.defineProperty(htmlProto, 'showPopover', {
    configurable: true,
    value(this: HTMLElement, opts?: { source?: Element }) {
      this.style.display = 'block'
      if (openPopovers.has(this)) return
      openPopovers.add(this)
      const event = new Event('toggle')
      Object.defineProperty(event, 'newState', { value: 'open' })
      if (opts?.source) Object.defineProperty(event, 'source', { value: opts.source })
      this.dispatchEvent(event)
    },
  })
  Object.defineProperty(htmlProto, 'hidePopover', {
    configurable: true,
    value(this: HTMLElement) {
      this.style.display = 'none'
      if (!openPopovers.has(this)) return
      openPopovers.delete(this)
      const event = new Event('toggle')
      Object.defineProperty(event, 'newState', { value: 'closed' })
      this.dispatchEvent(event)
    },
  })
  Object.defineProperty(htmlProto, 'matches', {
    configurable: true,
    value(this: HTMLElement, selector: string) {
      return selector === ':popover-open' ? openPopovers.has(this) : nativeMatches.call(this, selector)
    },
  })

  for (const [tag, ctor] of Object.entries({
    'um-modal': UmModal,
    'um-drawer': UmDrawer,
    'um-popover': UmPopover,
    'um-dropdown': UmDropdown,
    'um-dropdown-item': UmDropdownItem,
    'um-select': UmSelect,
    'um-copy-button': UmCopyButton,
    'um-money-field': UmMoneyField,
    'um-snippet': UmSnippet,
  })) {
    if (!customElements.get(tag)) customElements.define(tag, ctor)
  }
})

afterEach(() => {
  document.body.replaceChildren()
})

afterAll(() => {
  const restore = (target: object, name: string, descriptor?: PropertyDescriptor) => {
    if (descriptor) Object.defineProperty(target, name, descriptor)
    else Reflect.deleteProperty(target, name)
  }
  restore(dialogProto, 'showModal', origShowModal)
  restore(dialogProto, 'close', origClose)
  restore(htmlProto, 'showPopover', origShowPopover)
  restore(htmlProto, 'hidePopover', origHidePopover)
  restore(htmlProto, 'matches', origMatches)
})

describe('688: command buttons opening and closing um-modal and um-drawer', () => {
  it('opens and closes um-modal through commandfor/command in a browser without commands', () => {
    const opener = document.createElement('button')
    opener.id = 'open-modal-btn'
    opener.setAttribute('commandfor', 'proof-modal-dialog')
    opener.setAttribute('command', 'show-modal')

    const modal = document.createElement('um-modal') as UmModal
    modal.setAttribute('dialog-id', 'proof-modal-dialog')
    modal.textContent = 'Modal body'
    document.body.append(opener, modal)

    const dialog = modal.querySelector('dialog')!
    const closeBtn = modal.querySelector<HTMLButtonElement>('.modal-close-btn')!
    expect(dialog.id).toBe('proof-modal-dialog')
    // Chrome 135 to 138 know commands but not `request-close`, so the built-in button must not depend on one.
    expect(closeBtn.hasAttribute('commandfor')).toBe(false)

    const seen: Array<{ open: boolean; source?: Element | null }> = []
    modal.addEventListener('um-open-change', event => seen.push((event as CustomEvent).detail))

    const fallback = connectCommandInvokerFallback(document, { forceFallback: true })
    opener.click()
    expect(modal.open).toBe(true)
    expect(dialog.open).toBe(true)
    expect(seen[0]).toEqual({ open: true, source: opener })

    closeBtn.click()
    expect(modal.open).toBe(false)
    expect(dialog.open).toBe(false)
    expect(seen.slice(1)).toEqual([{ open: false, reason: 'action', returnValue: '' }])
    fallback.dispose()
  })

  it('keeps um-drawer closed when the open request is canceled', () => {
    const opener = document.createElement('button')
    const drawer = document.createElement('um-drawer') as UmDrawer
    drawer.setAttribute('dialog-id', 'proof-drawer-dialog')
    document.body.append(opener, drawer)

    const dialog = drawer.querySelector('dialog')!
    const cancelOnce = vi.fn((event: Event) => event.preventDefault())
    drawer.addEventListener('um-open-change', cancelOnce, { once: true })

    const cmd = new Event('command', { cancelable: true })
    Object.defineProperty(cmd, 'command', { value: 'show-modal' })
    Object.defineProperty(cmd, 'source', { value: opener })
    dialog.dispatchEvent(cmd)

    expect(cancelOnce).toHaveBeenCalledOnce()
    expect(drawer.open).toBe(false)
    // Without this the browser would open the dialog anyway.
    expect(cmd.defaultPrevented).toBe(true)
  })
})

describe('690: ToggleEvent.source reporting in um-popover and um-dropdown', () => {
  it('reports the invoking button in um-popover detail.source and lastInvoker (native and fallback)', () => {
    const external = document.createElement('button')
    external.id = 'ext-pop-btn'
    const pop = document.createElement('um-popover') as UmPopover
    pop.id = 'shared-um-pop'
    const inner = document.createElement('button')
    inner.slot = 'trigger'
    inner.textContent = 'Default trigger'
    pop.append(inner, document.createTextNode('Body'))
    document.body.append(external, pop)

    const popupEl = pop.querySelector<HTMLElement>('.popover')!
    const received: Array<{ open: boolean; source: Element | null }> = []
    pop.addEventListener('um-open-change', event => received.push((event as CustomEvent).detail))

    // Native ToggleEvent.source pointing to external invoker.
    popupEl.showPopover({ source: external } as unknown as undefined)
    expect(pop.lastInvoker).toBe(external)
    expect(received.at(-1)).toEqual({ open: true, source: external })

    popupEl.hidePopover()
    expect(received.at(-1)).toEqual({ open: false, source: external })
    expect(pop.lastInvoker).toBeNull()

    // Fallback when ToggleEvent.source is absent: resolves default trigger.
    popupEl.showPopover()
    expect(pop.lastInvoker).toBe(inner)
    expect(received.at(-1)).toEqual({ open: true, source: inner })
  })

  it('names the opener on close, not the button that closed the popover, and no button when code opened it', () => {
    const pop = document.createElement('um-popover') as UmPopover
    const trigger = document.createElement('button')
    trigger.slot = 'trigger'
    pop.append(trigger, document.createTextNode('Body'))
    const closer = document.createElement('button')
    document.body.append(pop, closer)
    const popupEl = pop.querySelector<HTMLElement>('.popover')!
    const sources: Array<Element | null> = []
    pop.addEventListener('um-open-change', event => sources.push((event as CustomEvent).detail.source))
    const toggle = (newState: string, source: Element | null) =>
      popupEl.dispatchEvent(Object.assign(new Event('toggle'), { newState, source }))

    toggle('open', trigger)
    toggle('closed', closer)
    toggle('open', null)
    expect(sources).toEqual([trigger, trigger, null])
  })

  it('restores focus to the invoking button on Escape in um-dropdown', () => {
    const external = document.createElement('button')
    external.id = 'ext-drop-btn'
    const dropdown = document.createElement('um-dropdown') as UmDropdown
    const trigger = document.createElement('button')
    trigger.slot = 'trigger'
    trigger.textContent = 'Actions'
    const item = document.createElement('um-dropdown-item')
    item.textContent = 'Rename'
    dropdown.append(trigger, item)
    document.body.append(external, dropdown)

    const menu = dropdown.querySelector<HTMLElement>('.dropdown')!
    menu.showPopover({ source: external } as unknown as undefined)
    expect(dropdown.lastInvoker).toBe(external)

    const menuItem = dropdown.querySelector<HTMLElement>('.dropdown-item')!
    menuItem.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(document.activeElement).toBe(external)
  })

  it('returns focus to the trigger of um-dropdown when the opener left the page', () => {
    const external = document.createElement('button')
    const dropdown = document.createElement('um-dropdown') as UmDropdown
    const trigger = document.createElement('button')
    trigger.slot = 'trigger'
    const item = document.createElement('um-dropdown-item')
    dropdown.append(trigger, item)
    document.body.append(external, dropdown)
    dropdown.querySelector<HTMLElement>('.dropdown')!.showPopover({ source: external } as unknown as undefined)
    external.remove()
    dropdown.querySelector('.dropdown-item')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(document.activeElement).toBe(trigger)
  })
})

describe('693: um-select opt-in styled-picker', () => {
  it('toggles data-styled-picker without altering native form semantics', () => {
    const el = document.createElement('um-select') as UmSelect
    el.setAttribute('label', 'Status')
    el.setAttribute('styled-picker', '')
    el.setAttribute('options', JSON.stringify([{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]))
    document.body.append(el)

    const wrapper = el.querySelector<HTMLElement>('.select-wrapper')!
    const select = el.querySelector<HTMLSelectElement>('select.select-native')!
    expect(wrapper.dataset.styledPicker).toBe('true')
    expect(select.options).toHaveLength(3)

    el.removeAttribute('styled-picker')
    expect(wrapper.dataset.styledPicker).toBeUndefined()
  })
})

describe('691: Trusted Types / strict CSP icon rendering in web components', () => {
  it('renders SVG icons via createElementNS with zero inline style attributes', () => {
    const copy = document.createElement('um-copy-button')
    copy.setAttribute('text', 'hello')
    const money = document.createElement('um-money-field')
    money.setAttribute('label', 'Amount')
    const snippet = document.createElement('um-snippet')
    snippet.textContent = 'pnpm check:csp'
    document.body.append(copy, money, snippet)

    expect(copy.querySelectorAll('svg')).toHaveLength(3)
    expect(money.querySelectorAll('svg')).toHaveLength(2)
    expect(snippet.querySelectorAll('svg')).toHaveLength(2)
    for (const host of [copy, money, snippet]) {
      for (const svg of host.querySelectorAll('svg')) {
        expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')
        expect(svg.getAttribute('style')).toBeNull()
      }
    }
  })
})
