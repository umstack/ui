import { StrictMode, act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Listbox, ListboxItem, ListboxSection } from '../src/listbox.js'
import { Menu, MenuItem, MenuSection } from '../src/menu.js'

let cleanup = async () => {}
beforeEach(() => { (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true })
afterEach(async () => { await cleanup(); vi.restoreAllMocks(); document.body.replaceChildren() })

async function mount(content: ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = async () => act(() => root.unmount())
  await act(() => root.render(<StrictMode>{content}</StrictMode>))
  return container
}

const press = (target: Element, key: string, init: KeyboardEventInit | boolean = false) => {
  const options: KeyboardEventInit = typeof init === 'boolean' ? { repeat: init } : init
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

it.each([
  ['menuitem', MenuItem],
  ['option', ListboxItem],
] as const)('activates a focused %s with Enter and Space', async (role, Item) => {
  const click = vi.fn()
  const container = await mount(
    <>
      <Item onClick={click}>Rename <button type="button">Help</button></Item>
      <Item disabled onClick={click}>Delete</Item>
    </>,
  )
  const [item, disabled] = container.querySelectorAll(`[role="${role}"]`)
  expect([press(item!, 'Enter'), press(item!, ' '), press(item!, 'a')]).toEqual([true, true, false])
  expect(click).toHaveBeenCalledTimes(2)
  // A held key would switch an option of a multi-select list on and off.
  expect(press(item!, ' ', true)).toBe(true)
  expect(click).toHaveBeenCalledTimes(2)
  // The nested control handles its own keys, and a disabled item stays inert.
  expect([press(item!.querySelector('button')!, 'Enter'), press(disabled!, 'Enter')]).toEqual([false, false])
  expect(click).toHaveBeenCalledTimes(2)
})

it('navigates Listbox with arrows, Home, End, skips disabled items, respects loop and ignores modified keys', async () => {
  const onAction = vi.fn()
  const onItemAction = vi.fn()
  const onItemClick = vi.fn()
  const onSelectionChange = vi.fn()
  const container = await mount(
    <Listbox
      aria-label="Fruit"
      selectionMode="single"
      onAction={onAction}
      onSelectionChange={onSelectionChange}
    >
      <ListboxSection title="Available">
        <ListboxItem value="apple" onAction={onItemAction} onClick={onItemClick}>Apple</ListboxItem>
        <ListboxItem value="banana" disabled onClick={onItemClick}>Banana</ListboxItem>
        <ListboxItem value="cherry">Cherry</ListboxItem>
      </ListboxSection>
    </Listbox>,
  )
  const [apple, banana, cherry] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect([apple!.tabIndex, banana!.tabIndex, cherry!.tabIndex]).toEqual([0, -1, -1])

  apple!.focus()
  // Modified keys must not hijack browser/OS shortcuts.
  expect(press(apple!, 'ArrowDown', { altKey: true })).toBe(false)
  expect(press(apple!, 'ArrowDown', { ctrlKey: true })).toBe(false)
  expect(press(apple!, 'ArrowDown', { metaKey: true })).toBe(false)
  expect(document.activeElement).toBe(apple)

  // ArrowDown skips disabled banana and focuses cherry.
  expect(press(apple!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(cherry)
  expect([apple!.tabIndex, banana!.tabIndex, cherry!.tabIndex]).toEqual([-1, -1, 0])

  // Wrapping forward from last returns to first.
  expect(press(cherry!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(apple)

  // End/Home jump to enabled boundaries.
  expect(press(apple!, 'End')).toBe(true)
  expect(document.activeElement).toBe(cherry)
  expect(press(cherry!, 'Home')).toBe(true)
  expect(document.activeElement).toBe(apple)

  // Enter activates once for onAction, item onAction, onClick, and selection.
  expect(press(apple!, 'Enter')).toBe(true)
  expect(onAction).toHaveBeenCalledExactlyOnceWith('apple')
  expect(onItemAction).toHaveBeenCalledExactlyOnceWith('apple')
  expect(onItemClick).toHaveBeenCalledTimes(1)
  expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['apple'])
  expect(apple!.getAttribute('aria-selected')).toBe('true')
})

it('navigates horizontal Listbox in RTL and stops at boundaries when loop is false', async () => {
  const container = await mount(
    <div dir="rtl">
      <Listbox aria-label="Steps" orientation="horizontal" loop={false}>
        <ListboxItem value="one">One</ListboxItem>
        <ListboxItem value="two">Two</ListboxItem>
        <ListboxItem value="three">Three</ListboxItem>
      </Listbox>
    </div>,
  )
  const listbox = container.querySelector<HTMLElement>('[role="listbox"]')!
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({
    direction: el === listbox ? 'rtl' : 'ltr',
  }) as CSSStyleDeclaration)

  const [one, two, three] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(listbox.getAttribute('aria-orientation')).toBe('horizontal')
  one!.focus()

  // In RTL horizontal mode, ArrowLeft moves forward and ArrowRight moves backward.
  expect(press(one!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(two)
  expect(press(two!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(three)
  // loop={false} clamps at end.
  expect(press(three!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(three)
  expect(press(three!, 'ArrowRight')).toBe(true)
  expect(document.activeElement).toBe(two)
})

it('navigates Menu with arrows, Home, End, keeps disabled items focusable without activating, and emits close requests', async () => {
  const onAction = vi.fn()
  const onClose = vi.fn()
  const onDisabledClick = vi.fn()
  const onEnabledClick = vi.fn()
  const container = await mount(
    <Menu aria-label="File" selectionMode="single" onAction={onAction} onClose={onClose}>
      <MenuSection title="Actions">
        <MenuItem value="open" onClick={onEnabledClick}>Open</MenuItem>
        <MenuItem value="share" disabled onClick={onDisabledClick}>Share</MenuItem>
        <MenuItem value="delete">Delete</MenuItem>
      </MenuSection>
    </Menu>,
  )
  const [open, share, del] = [...container.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  expect(open).toBeTruthy()
  expect([open!.tabIndex, share!.tabIndex, del!.tabIndex]).toEqual([0, -1, -1])

  open!.focus()
  // Disabled menu items remain focusable per WAI-ARIA Menu pattern.
  expect(press(open!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(share)
  expect(press(share!, 'Enter')).toBe(true)
  expect(onAction).not.toHaveBeenCalled()
  expect(onDisabledClick).not.toHaveBeenCalled()
  expect(onClose).not.toHaveBeenCalled()

  // Modified keys are ignored.
  expect(press(share!, 'ArrowDown', { ctrlKey: true })).toBe(false)
  expect(document.activeElement).toBe(share)

  // End/Home and ArrowUp wrap.
  expect(press(share!, 'End')).toBe(true)
  expect(document.activeElement).toBe(del)
  expect(press(del!, 'Home')).toBe(true)
  expect(document.activeElement).toBe(open)
  expect(press(open!, 'ArrowUp')).toBe(true)
  expect(document.activeElement).toBe(del)

  // Escape and Tab request menu close.
  expect(press(del!, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledWith('escape')
  expect(press(del!, 'Tab')).toBe(false)
  expect(onClose).toHaveBeenCalledWith('tab')

  // Space activates an enabled item once and requests select close.
  open!.focus()
  expect(press(open!, ' ')).toBe(true)
  expect(onAction).toHaveBeenCalledExactlyOnceWith('open')
  expect(onEnabledClick).toHaveBeenCalledTimes(1)
  expect(onClose).toHaveBeenCalledWith('select')
  expect(open!.getAttribute('aria-checked')).toBe('true')
})

it('supports typeahead, disabledKeys, multi-select range/select-all, and single click activation in Listbox', async () => {
  const onSelectionChange = vi.fn()
  const onItemClick = vi.fn()
  const onItemAction = vi.fn()
  const onDisabledClick = vi.fn()
  const container = await mount(
    <Listbox
      aria-label="Cities"
      selectionMode="multiple"
      disabledKeys={['odesa']}
      onSelectionChange={onSelectionChange}
    >
      <ListboxItem value="kyiv" onClick={onItemClick} onAction={onItemAction}>Kyiv</ListboxItem>
      <ListboxItem value="lviv">Lviv</ListboxItem>
      <ListboxItem value="odesa" onClick={onDisabledClick}>Odesa</ListboxItem>
      <ListboxItem value="kharkiv">Kharkiv</ListboxItem>
    </Listbox>,
  )
  const [kyiv, lviv, odesa, kharkiv] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(odesa!.getAttribute('aria-disabled')).toBe('true')

  // Clicking a disabledKeys item does not trigger onClick or selection.
  await act(() => { odesa!.click() })
  expect(onDisabledClick).not.toHaveBeenCalled()
  expect(onSelectionChange).not.toHaveBeenCalled()

  // Clicking an enabled item fires onClick and onAction once each.
  await act(() => { kyiv!.click() })
  expect(onItemClick).toHaveBeenCalledTimes(1)
  expect(onItemAction).toHaveBeenCalledExactlyOnceWith('kyiv')
  expect(onSelectionChange).toHaveBeenLastCalledWith(['kyiv'])

  // Typeahead moves focus without changing selection.
  expect(press(kyiv!, 'l')).toBe(true)
  expect(document.activeElement).toBe(lviv)
  expect(onSelectionChange).toHaveBeenCalledTimes(1)

  // Shift+ArrowDown extends range over enabled items (skipping disabled odesa).
  expect(press(lviv!, 'ArrowDown', { shiftKey: true })).toBe(true)
  expect(document.activeElement).toBe(kharkiv)
  expect(onSelectionChange).toHaveBeenLastCalledWith(['kyiv', 'lviv', 'kharkiv'])

  // Ctrl+A toggles all enabled items.
  expect(press(kharkiv!, 'a', { ctrlKey: true })).toBe(true)
  expect(onSelectionChange).toHaveBeenLastCalledWith([])
})

it.each([
  ['listbox', Listbox, ListboxItem],
  ['menu', Menu, MenuItem],
] as const)('shows an authored selected item in a %s without a selection mode', async (kind, Root, Item) => {
  const container = await mount(
    <Root aria-label="Views"><Item selected>List</Item><Item>Grid</Item></Root>,
  )
  const [list, grid] = [...container.querySelectorAll<HTMLElement>('[data-collection-item]')]
  expect([list!.dataset.selected, grid!.dataset.selected]).toEqual(['true', undefined])
  expect(list!.getAttribute('aria-selected')).toBe(kind === 'listbox' ? 'true' : null)
  expect(list!.hasAttribute('aria-checked')).toBe(false)
})

it('calls the latest callbacks when only they change', async () => {
  const first = vi.fn(), latest = vi.fn()
  const children = <ListboxItem value="a">Alpha</ListboxItem>
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = async () => act(() => root.unmount())
  for (const listener of [first, latest]) {
    await act(() => root.render(<Listbox aria-label="Letters" onAction={listener}>{children}</Listbox>))
  }
  await act(() => { container.querySelector<HTMLElement>('[role="option"]')!.click() })
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledExactlyOnceWith('a')
})
