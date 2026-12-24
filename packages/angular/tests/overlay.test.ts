import '@angular/compiler'
import {
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { UmButton } from '../dist/button.js'
import { UmDropdown, UmDropdownItem } from '../dist/dropdown.js'
import { UmPopover } from '../dist/popover.js'

const cleanups: Array<() => void> = []
const prototype = HTMLElement.prototype
const originalShow = Object.getOwnPropertyDescriptor(prototype, 'showPopover')
const originalHide = Object.getOwnPropertyDescriptor(prototype, 'hidePopover')
const originalMatches = Object.getOwnPropertyDescriptor(prototype, 'matches')
const nativeMatches = prototype.matches
const opened = new WeakSet<HTMLElement>()
const shown = vi.fn()
const hidden = vi.fn()

function togglePopoverState(node: HTMLElement, open: boolean) {
  if (opened.has(node) === open) return
  if (open) opened.add(node)
  else opened.delete(node)
  node.style.display = open ? 'block' : 'none'
  const event = new Event('toggle')
  Object.defineProperty(event, 'newState', { value: open ? 'open' : 'closed' })
  void Promise.resolve().then(() => node.dispatchEvent(event))
}

beforeAll(() => {
  Object.defineProperty(prototype, 'showPopover', {
    configurable: true,
    value(this: HTMLElement) {
      shown(this)
      togglePopoverState(this, true)
    },
  })
  Object.defineProperty(prototype, 'hidePopover', {
    configurable: true,
    value(this: HTMLElement) {
      hidden(this)
      togglePopoverState(this, false)
    },
  })
  Object.defineProperty(prototype, 'matches', {
    configurable: true,
    value(this: HTMLElement, selector: string) {
      return selector === ':popover-open' ? opened.has(this) : nativeMatches.call(this, selector)
    },
  })
})

beforeEach(() => {
  shown.mockClear()
  hidden.mockClear()
})

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  await Promise.resolve()
  await Promise.resolve()
  document.body.replaceChildren()
})

afterAll(() => {
  for (const [name, descriptor] of [
    ['showPopover', originalShow],
    ['hidePopover', originalHide],
    ['matches', originalMatches],
  ] as const) {
    if (descriptor) Object.defineProperty(prototype, name, descriptor)
    else Reflect.deleteProperty(prototype, name)
  }
})

async function render<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  const flush = async () => {
    app.tick()
    await Promise.resolve()
    await Promise.resolve()
    app.tick()
  }
  await flush()
  let destroyed = false
  const destroy = () => {
    if (destroyed) return
    destroyed = true
    ref.destroy()
    app.destroy()
  }
  cleanups.push(destroy)
  return { app, host, ref, flush, destroy }
}

function pressKey(node: Element, key: string) {
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function pointerDown(node: Element) {
  node.dispatchEvent(new Event('pointerdown', { bubbles: true }))
}

describe('Angular UmDropdown and UmPopover defect regressions', () => {
  it('syncs controlled open input to showPopover/hidePopover and dismisses on Escape and outside pointerdown', async () => {
    const onOpenChange = vi.fn()
    class Host {
      open = signal(true)
      onOpenChange = onOpenChange
    }
    Component({
      standalone: true,
      imports: [UmPopover],
      template: `
        <um-popover [open]="open()" (openChange)="onOpenChange($event)" trigger="Details">
          <p class="inside">Body</p>
        </um-popover>
      `,
    })(Host)

    const { host, ref, flush } = await render(Host)
    const popover = host.querySelector<HTMLElement>('.popover')!
    expect(popover.matches(':popover-open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = host.querySelector<HTMLElement>('.popover-trigger')!
    const inside = host.querySelector<HTMLElement>('.inside')!

    pointerDown(inside)
    pointerDown(trigger)
    expect(onOpenChange).not.toHaveBeenCalled()

    pressKey(inside, 'Escape')
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    ref.instance.open.set(false)
    await flush()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()

    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('requests close on Escape and outside pointerdown for controlled UmDropdown', async () => {
    const onOpenChange = vi.fn()
    class Host {
      open = signal(true)
      onOpenChange = onOpenChange
    }
    Component({
      standalone: true,
      imports: [UmDropdown, UmDropdownItem],
      template: `
        <um-dropdown [open]="open()" (openChange)="onOpenChange($event)" trigger="Actions">
          <um-dropdown-item>Edit</um-dropdown-item>
          <um-dropdown-item [disabled]="true">Archive</um-dropdown-item>
          <um-dropdown-item [danger]="true">Delete</um-dropdown-item>
        </um-dropdown>
      `,
    })(Host)

    const { host, ref, flush } = await render(Host)
    const menu = host.querySelector<HTMLElement>('.dropdown')!
    expect(menu.matches(':popover-open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = host.querySelector<HTMLElement>('.dropdown-trigger')!
    const [edit] = host.querySelectorAll<HTMLElement>('.dropdown-item')

    pointerDown(trigger)
    pointerDown(edit!)
    expect(onOpenChange).not.toHaveBeenCalled()

    pressKey(edit!, 'Escape')
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(document.activeElement).toBe(trigger)

    onOpenChange.mockClear()
    pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    ref.instance.open.set(false)
    await flush()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('provides menu keyboard navigation, roving focus, item tabIndex -1, and close-on-select with focus restoration', async () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    class Host {
      onSelect = onSelect
      onOpenChange = onOpenChange
    }
    Component({
      standalone: true,
      imports: [UmDropdown, UmDropdownItem],
      template: `
        <um-dropdown trigger="Actions" (openChange)="onOpenChange($event)">
          <um-dropdown-item (click)="onSelect()">Edit</um-dropdown-item>
          <um-dropdown-item [disabled]="true">Archive</um-dropdown-item>
          <um-dropdown-item [danger]="true">Delete</um-dropdown-item>
        </um-dropdown>
      `,
    })(Host)

    const { host, flush } = await render(Host)
    const trigger = host.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = host.querySelector<HTMLElement>('.dropdown')!
    const [edit, archive, remove] = host.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    expect(menu.getAttribute('popover')).toBe('auto')
    expect(edit!.tabIndex).toBe(-1)
    expect(archive!.tabIndex).toBe(-1)
    expect(remove!.tabIndex).toBe(-1)
    expect(archive!.getAttribute('aria-disabled')).toBe('true')

    pressKey(trigger, 'ArrowDown')
    await flush()
    expect(menu.matches(':popover-open')).toBe(true)
    expect(document.activeElement).toBe(edit)

    pressKey(edit!, 'ArrowDown')
    expect(document.activeElement).toBe(remove)

    pressKey(remove!, 'ArrowDown')
    expect(document.activeElement).toBe(edit)

    pressKey(edit!, 'ArrowUp')
    expect(document.activeElement).toBe(remove)

    pressKey(remove!, 'Home')
    expect(document.activeElement).toBe(edit)

    pressKey(edit!, 'End')
    expect(document.activeElement).toBe(remove)

    pressKey(remove!, 'Escape')
    await flush()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)

    menu.showPopover()
    await flush()
    expect(document.activeElement).toBe(edit)

    archive!.click()
    await flush()
    expect(menu.matches(':popover-open')).toBe(true)

    pressKey(edit!, 'Enter')
    await flush()
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('tracks uncontrolled aria-expanded, omits aria-labelledby without trigger, fixes Popover aria-haspopup, avoids nested buttons, and styles plain-text triggers', async () => {
    const userClick = vi.fn()
    class Host {
      userClick = userClick
    }
    Component({
      standalone: true,
      imports: [UmDropdown, UmDropdownItem, UmPopover, UmButton],
      template: `
        <um-dropdown trigger="Plain Menu">
          <um-dropdown-item>Item</um-dropdown-item>
        </um-dropdown>
        <um-dropdown>
          <um-dropdown-item>No Trigger Item</um-dropdown-item>
        </um-dropdown>
        <um-dropdown>
          <button trigger id="custom-btn" type="button" class="authored" (click)="userClick()">Authored</button>
          <um-dropdown-item>Owned</um-dropdown-item>
        </um-dropdown>
        <um-dropdown>
          <um-btn trigger color="primary">Button Trigger</um-btn>
          <um-dropdown-item>Btn Item</um-dropdown-item>
        </um-dropdown>
        <um-popover trigger="Tooltip Pop" popoverRole="tooltip">
          Tip
        </um-popover>
        <um-popover trigger="Alert Pop" popoverRole="alertdialog">
          Alert
        </um-popover>
        <um-popover popoverRole="dialog">
          <button trigger type="button" class="pop-authored">Pop Btn</button>
          Dialog body
        </um-popover>
      `,
    })(Host)

    const { host, flush } = await render(Host)

    const dropdowns = host.querySelectorAll<HTMLElement>('.dropdown')
    const plainTrigger = host.querySelector<HTMLButtonElement>('.dropdown-trigger.btn')!
    expect(plainTrigger).not.toBeNull()
    expect(plainTrigger.dataset.variant).toBe('flat')
    expect(plainTrigger.dataset.color).toBe('default')
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    dropdowns[0]!.showPopover()
    await flush()
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('true')
    expect(plainTrigger.getAttribute('data-open')).toBe('true')

    dropdowns[0]!.hidePopover()
    await flush()
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    expect(dropdowns[1]!.hasAttribute('aria-labelledby')).toBe(false)

    const authoredTrigger = host.querySelector<HTMLButtonElement>('#custom-btn')!
    expect(authoredTrigger.parentElement?.tagName).not.toBe('BUTTON')
    expect(authoredTrigger.classList.contains('dropdown-trigger')).toBe(true)
    expect(authoredTrigger.classList.contains('authored')).toBe(true)
    expect(dropdowns[2]!.getAttribute('aria-labelledby')).toBe('custom-btn')
    authoredTrigger.click()
    expect(userClick).toHaveBeenCalledOnce()

    const umBtnTrigger = host.querySelector<HTMLButtonElement>('um-btn button')!
    expect(umBtnTrigger.classList.contains('dropdown-trigger')).toBe(true)
    expect(umBtnTrigger.dataset.color).toBe('primary')
    expect(umBtnTrigger.getAttribute('aria-haspopup')).toBe('menu')

    const popoverTriggers = host.querySelectorAll<HTMLButtonElement>('.popover-trigger')
    expect(popoverTriggers[0]!.classList.contains('btn')).toBe(true)
    expect(popoverTriggers[0]!.dataset.variant).toBe('flat')
    expect(popoverTriggers[0]!.dataset.color).toBe('default')
    expect(popoverTriggers[0]!.hasAttribute('aria-haspopup')).toBe(false)
    expect(popoverTriggers[0]!.getAttribute('aria-expanded')).toBe('false')

    expect(popoverTriggers[1]!.getAttribute('aria-haspopup')).toBe('dialog')

    const popAuthored = host.querySelector<HTMLButtonElement>('.pop-authored')!
    expect(popAuthored.parentElement?.tagName).not.toBe('BUTTON')
    expect(popAuthored.classList.contains('popover-trigger')).toBe(true)
    expect(popAuthored.getAttribute('aria-haspopup')).toBe('dialog')
    expect(popAuthored.getAttribute('aria-expanded')).toBe('false')
    expect(host.querySelectorAll('button button')).toHaveLength(0)
  })

  it('follows a trigger that is added, replaced, or removed after mount', async () => {
    const onOpenChange = vi.fn()
    class Host {
      mode = signal<'none' | 'first' | 'second'>('none')
      text = signal<string | undefined>(undefined)
      onOpenChange = onOpenChange
    }
    Component({
      standalone: true,
      imports: [UmDropdown, UmDropdownItem],
      template: `
        <um-dropdown class="slotted" [open]="false" (openChange)="onOpenChange($event)">
          @if (mode() === 'first') { <button trigger class="first">First</button> }
          @if (mode() === 'second') { <button trigger class="second">Second</button> }
          <um-dropdown-item>Edit</um-dropdown-item>
        </um-dropdown>
        <um-dropdown class="texted" [open]="false" [trigger]="text()" (openChange)="onOpenChange($event)">
          <um-dropdown-item>Edit</um-dropdown-item>
        </um-dropdown>
      `,
    })(Host)
    const { host, ref, flush } = await render(Host)
    const slotted = host.querySelector<HTMLElement>('.slotted')!
    const slottedMenu = slotted.querySelector<HTMLElement>('.dropdown')!
    expect(slottedMenu.hasAttribute('aria-labelledby')).toBe(false)

    for (const mode of ['first', 'second'] as const) {
      ref.instance.mode.set(mode)
      await flush()
      const button = slotted.querySelector<HTMLButtonElement>(`.${mode}`)!
      expect(button.getAttribute('aria-expanded')).toBe('false')
      expect(slottedMenu.getAttribute('aria-labelledby')).toBe(button.id)
      onOpenChange.mockClear()
      button.click()
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    }
    ref.instance.mode.set('none')
    await flush()
    expect(slottedMenu.hasAttribute('aria-labelledby')).toBe(false)

    ref.instance.text.set('Actions')
    await flush()
    const texted = host.querySelector<HTMLElement>('.texted')!
    const textButton = texted.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    onOpenChange.mockClear()
    textButton.click()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(texted.querySelector('.dropdown')!.getAttribute('aria-labelledby')).toBe(textButton.id)
  })

  it('applies defaultOpen once, supports closeOnSelect=false, ArrowUp/Space/Tab, and cleans up on destroy', async () => {
    const onSelect = vi.fn()
    const onPopoverChange = vi.fn()
    class Host {
      defaultOpen = signal(true)
      onSelect = onSelect
      onPopoverChange = onPopoverChange
    }
    Component({
      standalone: true,
      imports: [UmPopover, UmDropdown, UmDropdownItem],
      template: `
        <um-popover [defaultOpen]="defaultOpen()" (openChange)="onPopoverChange($event)" trigger="Toggle">
          Content
        </um-popover>
        <um-dropdown [closeOnSelect]="false">
          <span trigger>Stay Open</span>
          <um-dropdown-item (click)="onSelect()">First</um-dropdown-item>
          <um-dropdown-item>Last</um-dropdown-item>
        </um-dropdown>
      `,
    })(Host)

    const { host, ref, flush, destroy } = await render(Host)
    const popover = host.querySelector<HTMLElement>('.popover')!
    expect(popover.matches(':popover-open')).toBe(true)
    expect(onPopoverChange).not.toHaveBeenCalled()

    popover.hidePopover()
    await flush()
    expect(onPopoverChange).toHaveBeenCalledExactlyOnceWith(false)

    // Changing defaultOpen back does not reopen an uncontrolled popover.
    ref.instance.defaultOpen.set(false)
    await flush()
    ref.instance.defaultOpen.set(true)
    await flush()
    expect(popover.matches(':popover-open')).toBe(false)

    const menuTrigger = host.querySelector<HTMLButtonElement>('.dropdown-trigger.btn')!
    expect(menuTrigger.dataset.variant).toBe('flat')
    const menu = host.querySelector<HTMLElement>('.dropdown')!
    const [first, last] = host.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    pressKey(menuTrigger, 'ArrowUp')
    await flush()
    expect(menu.matches(':popover-open')).toBe(true)
    expect(document.activeElement).toBe(last)

    pressKey(last!, 'Home')
    expect(document.activeElement).toBe(first)

    pressKey(first!, ' ')
    await flush()
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(true)

    pressKey(first!, 'Tab')
    await flush()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).not.toBe(menuTrigger)

    // Reopen popover then destroy: hides without emitting openChange.
    popover.showPopover()
    await flush()
    onPopoverChange.mockClear()
    destroy()
    await Promise.resolve()
    await Promise.resolve()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(onPopoverChange).not.toHaveBeenCalled()
  })
})
