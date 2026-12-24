import { render, type JSX } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button } from '../src/button.js'
import { Dropdown, DropdownItem } from '../src/dropdown.js'
import { Popover } from '../src/popover.js'

const disposers: Array<() => void> = []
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
  for (const dispose of disposers.splice(0)) dispose()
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

async function flushAll() {
  flush()
  await Promise.resolve()
  await Promise.resolve()
  flush()
}

function mount(view: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  const dispose = render(view, container)
  disposers.push(dispose)
  return {
    container,
    unmount: async () => {
      dispose()
      const idx = disposers.indexOf(dispose)
      if (idx >= 0) disposers.splice(idx, 1)
      await flushAll()
    },
  }
}

function pressKey(node: Element, key: string) {
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function pointerDown(node: Element) {
  node.dispatchEvent(new Event('pointerdown', { bubbles: true }))
}

describe('Solid Dropdown and Popover defect regressions', () => {
  it('syncs controlled open prop to showPopover/hidePopover and dismisses on Escape and outside pointerdown', async () => {
    const onOpenChange = vi.fn()
    const [open, setOpen] = createSignal(true)
    const { container } = mount(() => (
      <Popover open={open()} onOpenChange={onOpenChange} trigger="Details">
        <p class="inside">Body</p>
      </Popover>
    ))
    await flushAll()

    const popover = container.querySelector<HTMLElement>('.popover')!
    expect(popover.matches(':popover-open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = container.querySelector<HTMLElement>('.popover-trigger')!
    const inside = container.querySelector<HTMLElement>('.inside')!

    pointerDown(inside)
    pointerDown(trigger)
    expect(onOpenChange).not.toHaveBeenCalled()

    pressKey(inside, 'Escape')
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    pointerDown(document.body)
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    setOpen(false)
    await flushAll()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()

    pointerDown(document.body)
    pressKey(document.body, 'Escape')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('requests close on Escape and outside pointerdown for controlled Dropdown', async () => {
    const onOpenChange = vi.fn()
    const [open, setOpen] = createSignal(true)
    const { container } = mount(() => (
      <Dropdown open={open()} onOpenChange={onOpenChange} trigger="Actions">
        <DropdownItem>Edit</DropdownItem>
        <DropdownItem disabled>Archive</DropdownItem>
        <DropdownItem danger>Delete</DropdownItem>
      </Dropdown>
    ))
    await flushAll()

    const menu = container.querySelector<HTMLElement>('.dropdown')!
    expect(menu.matches(':popover-open')).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = container.querySelector<HTMLElement>('.dropdown-trigger')!
    const [edit] = container.querySelectorAll<HTMLElement>('.dropdown-item')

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
    setOpen(false)
    await flushAll()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('provides menu keyboard navigation, roving focus, item tabindex -1, and close-on-select with focus restoration', async () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    const { container } = mount(() => (
      <Dropdown trigger="Actions" onOpenChange={onOpenChange}>
        <DropdownItem onClick={onSelect}>Edit</DropdownItem>
        <DropdownItem disabled>Archive</DropdownItem>
        <DropdownItem danger>Delete</DropdownItem>
      </Dropdown>
    ))
    await flushAll()

    const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    const [edit, archive, remove] = container.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    expect(edit!.tabIndex).toBe(-1)
    expect(archive!.tabIndex).toBe(-1)
    expect(remove!.tabIndex).toBe(-1)
    expect(archive!.getAttribute('aria-disabled')).toBe('true')

    pressKey(trigger, 'ArrowDown')
    await flushAll()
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
    await flushAll()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)

    // Re-open and choose enabled item -> closes and restores focus to trigger.
    menu.showPopover()
    await flushAll()
    expect(document.activeElement).toBe(edit)

    archive!.click()
    await flushAll()
    expect(menu.matches(':popover-open')).toBe(true)

    pressKey(edit!, 'Enter')
    await flushAll()
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('tracks uncontrolled aria-expanded, omits aria-labelledby without trigger, fixes Popover aria-haspopup, avoids nested buttons, and styles plain-text triggers', async () => {
    let authoredBtn: HTMLButtonElement | undefined
    const userClick = vi.fn()
    const { container } = mount(() => (
      <div>
        <Dropdown trigger="Plain Menu">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <Dropdown>
          <DropdownItem>No Trigger Item</DropdownItem>
        </Dropdown>
        <Dropdown
          trigger={
            <button ref={authoredBtn} id="custom-btn" type="button" class="authored" onClick={userClick}>
              Authored
            </button>
          }
        >
          <DropdownItem>Owned</DropdownItem>
        </Dropdown>
        <Popover trigger="Tooltip Pop" role="tooltip">
          Tip
        </Popover>
        <Popover trigger="Alert Pop" role="alertdialog">
          Alert
        </Popover>
        <Popover
          trigger={<button type="button" class="pop-authored">Pop Btn</button>}
          role="dialog"
        >
          Dialog body
        </Popover>
      </div>
    ))
    await flushAll()

    const dropdowns = container.querySelectorAll<HTMLElement>('.dropdown')
    const plainTrigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger.btn')!
    expect(plainTrigger).not.toBeNull()
    expect(plainTrigger.dataset.variant).toBe('flat')
    expect(plainTrigger.dataset.color).toBe('default')
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    dropdowns[0]!.showPopover()
    await flushAll()
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('true')
    expect(plainTrigger.getAttribute('data-open')).toBe('true')

    dropdowns[0]!.hidePopover()
    await flushAll()
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    expect(dropdowns[1]!.hasAttribute('aria-labelledby')).toBe(false)

    const authoredTrigger = container.querySelector<HTMLButtonElement>('#custom-btn')!
    expect(authoredTrigger).toBe(authoredBtn)
    expect(authoredTrigger.closest('button')).toBe(authoredTrigger)
    expect(authoredTrigger.parentElement?.tagName).not.toBe('BUTTON')
    expect(authoredTrigger.classList.contains('dropdown-trigger')).toBe(true)
    expect(authoredTrigger.classList.contains('authored')).toBe(true)
    expect(dropdowns[2]!.getAttribute('aria-labelledby')).toBe('custom-btn')
    authoredTrigger.click()
    expect(userClick).toHaveBeenCalledOnce()

    const popoverTriggers = container.querySelectorAll<HTMLButtonElement>('.popover-trigger')
    expect(popoverTriggers[0]!.classList.contains('btn')).toBe(true)
    expect(popoverTriggers[0]!.dataset.variant).toBe('flat')
    expect(popoverTriggers[0]!.dataset.color).toBe('default')
    expect(popoverTriggers[0]!.hasAttribute('aria-haspopup')).toBe(false)
    expect(popoverTriggers[0]!.getAttribute('aria-expanded')).toBe('false')

    expect(popoverTriggers[1]!.getAttribute('aria-haspopup')).toBe('dialog')

    const popAuthored = container.querySelector<HTMLButtonElement>('.pop-authored')!
    expect(popAuthored.parentElement?.tagName).not.toBe('BUTTON')
    expect(popAuthored.classList.contains('popover-trigger')).toBe(true)
    expect(popAuthored.getAttribute('aria-haspopup')).toBe('dialog')
    expect(popAuthored.getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })

  it('uses a umstack Button trigger as the single native button', async () => {
    let menuBtn: HTMLButtonElement | HTMLAnchorElement | undefined
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    const { container } = mount(() => (
      <>
        <Dropdown trigger={<Button ref={(el) => { menuBtn = el }} color="primary" onClick={onClick}>Menu</Button>}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <Popover open={false} onOpenChange={onOpenChange} trigger={<Button>Details</Button>}>Body</Popover>
      </>
    ))
    await flushAll()

    const menuTrigger = menuBtn as HTMLButtonElement
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    expect(menuTrigger.matches('button.btn.dropdown-trigger[data-color="primary"]')).toBe(true)
    expect(menuTrigger.getAttribute('popovertarget')).toBe(menu.id)
    expect(menuTrigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(menuTrigger.getAttribute('aria-expanded')).toBe('false')
    expect(menu.getAttribute('aria-labelledby')).toBe(menuTrigger.id)
    menuTrigger.click()
    expect(onClick).toHaveBeenCalledOnce()

    const popoverTrigger = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    expect(popoverTrigger.hasAttribute('popovertarget')).toBe(false)
    popoverTrigger.click()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })

  it('applies defaultOpen once, uses latest callback without resubscribing, and cleans up on unmount', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const [defaultOpen, setDefaultOpen] = createSignal(true)
    const [handler, setHandler] = createSignal<(open: boolean) => void>(() => first)
    const { container, unmount } = mount(() => (
      <Popover defaultOpen={defaultOpen()} onOpenChange={handler()} trigger="Toggle">
        Content
      </Popover>
    ))
    await flushAll()

    const popover = container.querySelector<HTMLElement>('.popover')!
    const addSpy = vi.spyOn(popover, 'addEventListener')
    const removeSpy = vi.spyOn(popover, 'removeEventListener')

    expect(popover.matches(':popover-open')).toBe(true)
    expect(first).not.toHaveBeenCalled()

    setDefaultOpen(false)
    setHandler(() => second)
    await flushAll()
    expect(addSpy).not.toHaveBeenCalled()
    expect(removeSpy).not.toHaveBeenCalled()
    expect(popover.matches(':popover-open')).toBe(true)

    popover.hidePopover()
    await flushAll()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledExactlyOnceWith(false)

    setDefaultOpen(true)
    await flushAll()
    expect(popover.matches(':popover-open')).toBe(false)

    popover.showPopover()
    await flushAll()
    second.mockClear()
    await unmount()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(second).not.toHaveBeenCalled()

    addSpy.mockRestore()
    removeSpy.mockRestore()
  })

  it('creates an authored trigger once and follows it when it is replaced after mount', async () => {
    const refs: HTMLElement[] = []
    const onOpenChange = vi.fn()
    const [ready, setReady] = createSignal(false)
    const [present, setPresent] = createSignal(true)
    const host = document.createElement('div')
    document.body.append(host)
    disposers.push(render(() => (
      <>
        <Popover trigger={<button ref={(el: HTMLButtonElement) => { refs.push(el) }}>Once</button>}>Body</Popover>
        <Dropdown
          open={false}
          onOpenChange={onOpenChange}
          trigger={present() ? (ready() ? <button class="ready">Ready</button> : 'Loading') : undefined}
        >
          <DropdownItem>Edit</DropdownItem>
        </Dropdown>
      </>
    ), host))
    flush()
    expect(refs).toHaveLength(1)
    expect(host.querySelector('.popover-trigger')).toBe(refs[0])

    const triggers = () => [...host.querySelectorAll<HTMLButtonElement>('.dropdown-trigger')]
    expect(triggers().map(node => node.textContent)).toEqual(['Loading'])

    setReady(true)
    flush()
    expect(host.querySelector('button button')).toBeNull()
    expect(triggers().map(node => node.textContent)).toEqual(['Ready'])
    triggers()[0]!.click()
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)

    // Back to text: Escape must return focus to the button that is on screen now.
    setReady(false)
    flush()
    host.querySelector<HTMLElement>('.dropdown')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    )
    expect(document.activeElement).toBe(triggers()[0])

    setPresent(false)
    flush()
    expect(triggers()).toEqual([])
  })

  it('supports closeOnSelect={false}, ArrowUp opening to last item, Space activation, and Tab close without stealing focus', async () => {
    const onSelect = vi.fn()
    const authoredKeyDown = vi.fn()
    const { container } = mount(() => (
      <Dropdown
        closeOnSelect={false}
        trigger={
          <button type="button" onKeyDown={authoredKeyDown}>
            Stay Open
          </button>
        }
      >
        <DropdownItem onClick={onSelect}>First</DropdownItem>
        <DropdownItem>Last</DropdownItem>
      </Dropdown>
    ))
    await flushAll()

    const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    const [first, last] = container.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    pressKey(trigger, 'ArrowUp')
    await flushAll()
    expect(authoredKeyDown).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(true)
    expect(document.activeElement).toBe(last)

    pressKey(last!, 'Home')
    expect(document.activeElement).toBe(first)

    pressKey(first!, ' ')
    await flushAll()
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(true)

    pressKey(first!, 'Tab')
    await flushAll()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).not.toBe(trigger)
  })
})
