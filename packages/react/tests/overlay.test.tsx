import { StrictMode, act, createRef, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button } from '../src/button.js'
import { Dropdown, DropdownItem } from '../src/dropdown.js'
import { Popover } from '../src/popover.js'

const roots: Root[] = []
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
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  shown.mockClear()
  hidden.mockClear()
})

afterEach(async () => {
  await act(async () => {
    for (const root of roots.splice(0)) root.unmount()
  })
  document.body.replaceChildren()
  vi.unstubAllGlobals()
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

function mount() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  roots.push(root)
  return {
    container,
    render: (content: ReactNode) =>
      act(async () => {
        root.render(<StrictMode>{content}</StrictMode>)
        await Promise.resolve()
        await Promise.resolve()
      }),
    unmount: () =>
      act(async () => {
        root.unmount()
        const index = roots.indexOf(root)
        if (index >= 0) roots.splice(index, 1)
        await Promise.resolve()
        await Promise.resolve()
      }),
  }
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

function pressKey(node: Element, key: string) {
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
}

function pointerDown(node: Element) {
  node.dispatchEvent(new Event('pointerdown', { bubbles: true }))
}

describe('React Dropdown and Popover defect regressions', () => {
  it('requests close on Escape and outside pointerdown for controlled Popover without repeating the current controlled value', async () => {
    const onOpenChange = vi.fn()
    const { container, render } = mount()
    await render(
      <Popover open onOpenChange={onOpenChange} trigger="Details">
        <p className="inside">Body</p>
      </Popover>,
    )

    // Opening to match controlled open=true must not re-emit onOpenChange(true).
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = container.querySelector<HTMLElement>('.popover-trigger')!
    const inside = container.querySelector<HTMLElement>('.inside')!

    await act(async () => {
      pointerDown(inside)
      pointerDown(trigger)
    })
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(async () => {
      pressKey(inside, 'Escape')
    })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    onOpenChange.mockClear()
    await act(async () => {
      pointerDown(document.body)
    })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

    // Closing to match controlled open=false must not re-emit onOpenChange(false) and must stop listening.
    onOpenChange.mockClear()
    await render(
      <Popover open={false} onOpenChange={onOpenChange} trigger="Details">
        <p className="inside">Body</p>
      </Popover>,
    )
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(async () => {
      pointerDown(document.body)
      pressKey(document.body, 'Escape')
    })
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('requests close on Escape and outside pointerdown for controlled Dropdown', async () => {
    const onOpenChange = vi.fn()
    const { container, render } = mount()
    await render(
      <Dropdown open onOpenChange={onOpenChange} trigger="Actions">
        <DropdownItem>Edit</DropdownItem>
        <DropdownItem disabled>Archive</DropdownItem>
        <DropdownItem danger>Delete</DropdownItem>
      </Dropdown>,
    )
    expect(onOpenChange).not.toHaveBeenCalled()

    const trigger = container.querySelector<HTMLElement>('.dropdown-trigger')!
    const [edit] = container.querySelectorAll<HTMLElement>('.dropdown-item')

    await act(async () => {
      pointerDown(trigger)
      pointerDown(edit!)
    })
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(async () => {
      pressKey(edit!, 'Escape')
    })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(document.activeElement).toBe(trigger)

    onOpenChange.mockClear()
    await act(async () => {
      pointerDown(document.body)
    })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
  })

  it('provides menu keyboard navigation, roving focus, item tabIndex -1, and close-on-select with focus restoration', async () => {
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    const { container, render } = mount()
    await render(
      <Dropdown trigger="Actions" onOpenChange={onOpenChange}>
        <DropdownItem onClick={onSelect}>Edit</DropdownItem>
        <DropdownItem disabled>Archive</DropdownItem>
        <DropdownItem danger>Delete</DropdownItem>
      </Dropdown>,
    )

    const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    const [edit, archive, remove] = container.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    expect(edit!.tabIndex).toBe(-1)
    expect(archive!.tabIndex).toBe(-1)
    expect(remove!.tabIndex).toBe(-1)

    await act(async () => {
      pressKey(trigger, 'ArrowDown')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(menu.matches(':popover-open')).toBe(true)
    expect(document.activeElement).toBe(edit)

    await act(async () => { pressKey(edit!, 'ArrowDown') })
    expect(document.activeElement).toBe(remove)

    await act(async () => { pressKey(remove!, 'ArrowDown') })
    expect(document.activeElement).toBe(edit)

    await act(async () => { pressKey(edit!, 'ArrowUp') })
    expect(document.activeElement).toBe(remove)

    await act(async () => { pressKey(remove!, 'Home') })
    expect(document.activeElement).toBe(edit)

    await act(async () => { pressKey(edit!, 'End') })
    expect(document.activeElement).toBe(remove)

    await act(async () => {
      pressKey(remove!, 'Escape')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)

    // Re-open and choose enabled item -> closes and restores focus to trigger.
    await act(async () => {
      menu.showPopover()
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(document.activeElement).toBe(edit)

    await act(async () => {
      archive!.click()
      await Promise.resolve()
    })
    expect(menu.matches(':popover-open')).toBe(true)

    await act(async () => {
      pressKey(edit!, 'Enter')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('tracks uncontrolled aria-expanded, omits aria-labelledby without trigger, fixes Popover aria-haspopup, avoids nested buttons, and styles plain-text triggers', async () => {
    const buttonRef = createRef<HTMLButtonElement>()
    const userClick = vi.fn()
    const { container, render } = mount()
    await render(
      <div>
        <Dropdown trigger="Plain Menu">
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <Dropdown>
          <DropdownItem>No Trigger Item</DropdownItem>
        </Dropdown>
        <Dropdown
          trigger={
            <button ref={buttonRef} id="custom-btn" type="button" className="authored" onClick={userClick}>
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
          trigger={<button type="button" className="pop-authored">Pop Btn</button>}
          role="dialog"
        >
          Dialog body
        </Popover>
      </div>,
    )

    const dropdowns = container.querySelectorAll<HTMLElement>('.dropdown')
    const plainTrigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger.btn')!
    expect(plainTrigger).not.toBeNull()
    expect(plainTrigger.dataset.variant).toBe('flat')
    expect(plainTrigger.dataset.color).toBe('default')
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    await act(async () => {
      dropdowns[0]!.showPopover()
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('true')
    expect(plainTrigger.getAttribute('data-open')).toBe('true')

    await act(async () => {
      dropdowns[0]!.hidePopover()
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(plainTrigger.getAttribute('aria-expanded')).toBe('false')

    // Missing trigger must not produce a dangling aria-labelledby.
    expect(dropdowns[1]!.hasAttribute('aria-labelledby')).toBe(false)

    // Native button trigger must not be nested inside another button and must keep id, ref, and handlers.
    const authoredTrigger = container.querySelector<HTMLButtonElement>('#custom-btn')!
    expect(authoredTrigger).toBe(buttonRef.current)
    expect(authoredTrigger.closest('button')).toBe(authoredTrigger)
    expect(authoredTrigger.parentElement?.tagName).not.toBe('BUTTON')
    expect(authoredTrigger.classList.contains('dropdown-trigger')).toBe(true)
    expect(authoredTrigger.classList.contains('authored')).toBe(true)
    expect(dropdowns[2]!.getAttribute('aria-labelledby')).toBe('custom-btn')
    await act(async () => { authoredTrigger.click() })
    expect(userClick).toHaveBeenCalledOnce()

    // Popover aria-haspopup and plain-text / button trigger handling.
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
  })

  it('uses a umstack Button trigger as the single native button', async () => {
    const buttonRef = createRef<HTMLButtonElement>()
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    const { container, render } = mount()
    await render(
      <>
        <Dropdown trigger={<Button ref={buttonRef} color="primary" onClick={onClick}>Menu</Button>}>
          <DropdownItem>Item</DropdownItem>
        </Dropdown>
        <Popover open={false} onOpenChange={onOpenChange} trigger={<Button>Details</Button>}>Body</Popover>
      </>,
    )

    const menuTrigger = buttonRef.current!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    expect(menuTrigger.matches('button.btn.dropdown-trigger[data-color="primary"]')).toBe(true)
    expect(menuTrigger.getAttribute('popovertarget')).toBe(menu.id)
    expect(menuTrigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(menuTrigger.getAttribute('aria-expanded')).toBe('false')
    expect(menu.getAttribute('aria-labelledby')).toBe(menuTrigger.id)
    await act(async () => { menuTrigger.click() })
    expect(onClick).toHaveBeenCalledOnce()

    const popoverTrigger = container.querySelector<HTMLButtonElement>('.popover-trigger')!
    expect(popoverTrigger.hasAttribute('popovertarget')).toBe(false)
    await act(async () => { popoverTrigger.click() })
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(container.querySelectorAll('button button')).toHaveLength(0)
  })

  it('applies defaultOpen once under StrictMode, uses latest callback without resubscribing, and cleans up on unmount', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { container, render, unmount } = mount()
    await render(
      <Popover defaultOpen onOpenChange={first} trigger="Toggle">
        Content
      </Popover>,
    )
    const popover = container.querySelector<HTMLElement>('.popover')!
    const addSpy = vi.spyOn(popover, 'addEventListener')
    const removeSpy = vi.spyOn(popover, 'removeEventListener')

    expect(popover.matches(':popover-open')).toBe(true)
    expect(first).not.toHaveBeenCalled()

    await render(
      <Popover defaultOpen={false} onOpenChange={second} trigger="Toggle">
        Updated
      </Popover>,
    )
    expect(addSpy).not.toHaveBeenCalled()
    expect(removeSpy).not.toHaveBeenCalled()
    expect(popover.matches(':popover-open')).toBe(true)

    await act(async () => {
      popover.hidePopover()
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledExactlyOnceWith(false)

    // Changing defaultOpen back to true must not reopen the closed uncontrolled popover.
    await render(
      <Popover defaultOpen onOpenChange={second} trigger="Toggle">
        Updated
      </Popover>,
    )
    expect(popover.matches(':popover-open')).toBe(false)

    // Reopen, then unmount: must hide without notifying onOpenChange.
    await act(async () => {
      popover.showPopover()
      await Promise.resolve()
      await Promise.resolve()
    })
    second.mockClear()
    await unmount()
    await flushMicrotasks()
    expect(popover.matches(':popover-open')).toBe(false)
    expect(second).not.toHaveBeenCalled()

    addSpy.mockRestore()
    removeSpy.mockRestore()
  })

  it('supports closeOnSelect={false}, ArrowUp opening to last item, Space activation, Tab close without stealing focus, and authored button handler composition', async () => {
    const onSelect = vi.fn()
    const authoredKeyDown = vi.fn()
    const callbackRef = vi.fn()
    const { container, render, unmount } = mount()

    await render(
      <div>
        <Dropdown
          closeOnSelect={false}
          trigger={
            <button ref={callbackRef} type="button" onKeyDown={authoredKeyDown}>
              Stay Open
            </button>
          }
        >
          <DropdownItem onClick={onSelect}>First</DropdownItem>
          <DropdownItem>Last</DropdownItem>
        </Dropdown>
      </div>,
    )

    const trigger = container.querySelector<HTMLButtonElement>('.dropdown-trigger')!
    const menu = container.querySelector<HTMLElement>('.dropdown')!
    const [first, last] = container.querySelectorAll<HTMLButtonElement>('.dropdown-item')

    expect(callbackRef).toHaveBeenCalledWith(trigger)

    await act(async () => {
      pressKey(trigger, 'ArrowUp')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(authoredKeyDown).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(true)
    expect(document.activeElement).toBe(last)

    await act(async () => { pressKey(last!, 'Home') })
    expect(document.activeElement).toBe(first)

    // Space activates item, and closeOnSelect={false} keeps menu open.
    await act(async () => {
      pressKey(first!, ' ')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(onSelect).toHaveBeenCalledOnce()
    expect(menu.matches(':popover-open')).toBe(true)

    // Tab closes the menu without pulling focus back to the trigger.
    await act(async () => {
      pressKey(first!, 'Tab')
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(menu.matches(':popover-open')).toBe(false)
    expect(document.activeElement).not.toBe(trigger)

    await unmount()
    expect(callbackRef).toHaveBeenLastCalledWith(null)
  })
})
