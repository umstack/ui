import { CollectionController } from '@umstack/core'
import { createSignal, flush, For, Show } from 'solid-js'
import { render } from '@solidjs/web'
import type { JSX } from '@solidjs/web'
import { afterEach, expect, it, vi } from 'vitest'
import { Listbox, ListboxItem, ListboxSection } from '../src/listbox.js'
import { Menu, MenuItem, MenuSection } from '../src/menu.js'

let cleanup = () => {}
afterEach(() => { cleanup(); vi.restoreAllMocks(); document.body.replaceChildren() })

function mount(content: () => JSX.Element) {
  const container = document.createElement('div')
  document.body.append(container)
  cleanup = render(content, container)
  flush()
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
] as const)('activates a focused standalone %s with Enter and Space', (role, Item) => {
  const click = vi.fn()
  const container = mount(() => (
    <>
      <Item onClick={click}>Rename <button type="button">Help</button></Item>
      <Item disabled onClick={click}>Delete</Item>
    </>
  ))
  const [item, disabled] = container.querySelectorAll(`[role="${role}"]`)
  expect([press(item!, 'Enter'), press(item!, ' '), press(item!, 'a')]).toEqual([true, true, false])
  expect(click).toHaveBeenCalledTimes(2)
  // A held key does not repeatedly fire activation.
  expect(press(item!, ' ', true)).toBe(true)
  expect(click).toHaveBeenCalledTimes(2)
  // The nested control handles its own keys, and a disabled item stays inert.
  expect([press(item!.querySelector('button')!, 'Enter'), press(disabled!, 'Enter')]).toEqual([false, false])
  expect(click).toHaveBeenCalledTimes(2)
})

it('navigates Listbox with arrows, Home, End, skips disabled items, respects loop and ignores modified keys', () => {
  const onAction = vi.fn()
  const onItemAction = vi.fn()
  const onItemClick = vi.fn()
  const onSelectionChange = vi.fn()
  const container = mount(() => (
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
    </Listbox>
  ))
  const [apple, banana, cherry] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect([apple!.tabIndex, banana!.tabIndex, cherry!.tabIndex]).toEqual([0, -1, -1])

  apple!.focus()
  expect(press(apple!, 'ArrowDown', { altKey: true })).toBe(false)
  expect(press(apple!, 'ArrowDown', { ctrlKey: true })).toBe(false)
  expect(press(apple!, 'ArrowDown', { metaKey: true })).toBe(false)
  expect(document.activeElement).toBe(apple)

  expect(press(apple!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(cherry)
  expect([apple!.tabIndex, banana!.tabIndex, cherry!.tabIndex]).toEqual([-1, -1, 0])

  expect(press(cherry!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(apple)

  expect(press(apple!, 'End')).toBe(true)
  expect(document.activeElement).toBe(cherry)
  expect(press(cherry!, 'Home')).toBe(true)
  expect(document.activeElement).toBe(apple)

  expect(press(apple!, 'Enter')).toBe(true)
  expect(onAction).toHaveBeenCalledExactlyOnceWith('apple')
  expect(onItemAction).toHaveBeenCalledExactlyOnceWith('apple')
  expect(onItemClick).toHaveBeenCalledTimes(1)
  expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['apple'])
  expect(apple!.getAttribute('aria-selected')).toBe('true')
})

it('navigates horizontal Listbox in RTL and stops at boundaries when loop is false', () => {
  const container = mount(() => (
    <div dir="rtl">
      <Listbox aria-label="Steps" orientation="horizontal" loop={false}>
        <ListboxItem value="one">One</ListboxItem>
        <ListboxItem value="two">Two</ListboxItem>
        <ListboxItem value="three">Three</ListboxItem>
      </Listbox>
    </div>
  ))
  const listbox = container.querySelector<HTMLElement>('[role="listbox"]')!
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({
    direction: el === listbox ? 'rtl' : 'ltr',
  }) as CSSStyleDeclaration)

  const [one, two, three] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(listbox.getAttribute('aria-orientation')).toBe('horizontal')
  one!.focus()

  expect(press(one!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(two)
  expect(press(two!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(three)
  expect(press(three!, 'ArrowLeft')).toBe(true)
  expect(document.activeElement).toBe(three)
  expect(press(three!, 'ArrowRight')).toBe(true)
  expect(document.activeElement).toBe(two)
})

it('navigates Menu with arrows, Home, End, keeps disabled items focusable without activating, and emits close requests', () => {
  const onAction = vi.fn()
  const onClose = vi.fn()
  const onDisabledClick = vi.fn()
  const onEnabledClick = vi.fn()
  const container = mount(() => (
    <Menu aria-label="File" selectionMode="single" onAction={onAction} onClose={onClose}>
      <MenuSection title="Actions">
        <MenuItem value="open" onClick={onEnabledClick}>Open</MenuItem>
        <MenuItem value="share" disabled onClick={onDisabledClick}>Share</MenuItem>
        <MenuItem value="delete">Delete</MenuItem>
      </MenuSection>
    </Menu>
  ))
  const [open, share, del] = [...container.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  expect(open).toBeTruthy()
  expect([open!.tabIndex, share!.tabIndex, del!.tabIndex]).toEqual([0, -1, -1])

  open!.focus()
  expect(press(open!, 'ArrowDown')).toBe(true)
  expect(document.activeElement).toBe(share)
  expect(press(share!, 'Enter')).toBe(true)
  expect(onAction).not.toHaveBeenCalled()
  expect(onDisabledClick).not.toHaveBeenCalled()
  expect(onClose).not.toHaveBeenCalled()

  expect(press(share!, 'ArrowDown', { ctrlKey: true })).toBe(false)
  expect(document.activeElement).toBe(share)

  expect(press(share!, 'End')).toBe(true)
  expect(document.activeElement).toBe(del)
  expect(press(del!, 'Home')).toBe(true)
  expect(document.activeElement).toBe(open)
  expect(press(open!, 'ArrowUp')).toBe(true)
  expect(document.activeElement).toBe(del)

  expect(press(del!, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledWith('escape')
  expect(press(del!, 'Tab')).toBe(false)
  expect(onClose).toHaveBeenCalledWith('tab')

  open!.focus()
  expect(press(open!, ' ')).toBe(true)
  expect(onAction).toHaveBeenCalledExactlyOnceWith('open')
  expect(onEnabledClick).toHaveBeenCalledTimes(1)
  expect(onClose).toHaveBeenCalledWith('select')
  expect(open!.getAttribute('aria-checked')).toBe('true')
})

it('supports typeahead, disabledKeys, multi-select range/select-all, and single click activation in Listbox', () => {
  const onSelectionChange = vi.fn()
  const onItemClick = vi.fn()
  const onItemAction = vi.fn()
  const onDisabledClick = vi.fn()
  const container = mount(() => (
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
    </Listbox>
  ))
  const [kyiv, lviv, odesa, kharkiv] = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(odesa!.getAttribute('aria-disabled')).toBe('true')

  odesa!.click()
  expect(onDisabledClick).not.toHaveBeenCalled()
  expect(onSelectionChange).not.toHaveBeenCalled()

  kyiv!.click()
  expect(onItemClick).toHaveBeenCalledTimes(1)
  expect(onItemAction).toHaveBeenCalledExactlyOnceWith('kyiv')
  expect(onSelectionChange).toHaveBeenLastCalledWith(['kyiv'])

  expect(press(kyiv!, 'l')).toBe(true)
  expect(document.activeElement).toBe(lviv)
  expect(onSelectionChange).toHaveBeenCalledTimes(1)

  expect(press(lviv!, 'ArrowDown', { shiftKey: true })).toBe(true)
  expect(document.activeElement).toBe(kharkiv)
  expect(onSelectionChange).toHaveBeenLastCalledWith(['kyiv', 'lviv', 'kharkiv'])

  expect(press(kharkiv!, 'a', { ctrlKey: true })).toBe(true)
  expect(onSelectionChange).toHaveBeenLastCalledWith([])
})

it.each([
  ['listbox', Listbox, ListboxItem],
  ['menu', Menu, MenuItem],
] as const)('shows an authored selected item in a %s without a selection mode', (kind, Root, Item) => {
  const container = mount(() => (
    <Root aria-label="Views"><Item selected>List</Item><Item>Grid</Item></Root>
  ))
  const [list, grid] = [...container.querySelectorAll<HTMLElement>('[data-collection-item]')]
  expect([list!.dataset.selected, grid!.dataset.selected]).toEqual(['true', undefined])
  expect(list!.getAttribute('aria-selected')).toBe(kind === 'listbox' ? 'true' : null)
  expect(list!.hasAttribute('aria-checked')).toBe(false)
})

it('calls the latest callbacks when only they change and picks up dynamic selection, disabledKeys, and Show/For items', async () => {
  const first = vi.fn()
  const latest = vi.fn()
  const [handler, setHandler] = createSignal<{ fn: (key: string) => void }>({ fn: first })
  const [selected, setSelected] = createSignal<string[]>(['a'])
  const [disabled, setDisabled] = createSignal<string[]>([])
  const [items, setItems] = createSignal([{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }])
  const [showExtra, setShowExtra] = createSignal(false)

  const container = mount(() => (
    <Listbox
      aria-label="Letters"
      selectionMode="single"
      selectedKeys={selected()}
      disabledKeys={disabled()}
      onAction={handler().fn}
    >
      <For each={items()}>
        {item => <ListboxItem value={item.key}>{item.label}</ListboxItem>}
      </For>
      <Show when={showExtra()}>
        <ListboxItem value="c">Gamma</ListboxItem>
      </Show>
    </Listbox>
  ))

  setHandler({ fn: latest })
  flush()
  container.querySelector<HTMLElement>('[data-key="a"]')!.click()
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledExactlyOnceWith('a')

  // Controlled selection stays on 'a' until owner updates selectedKeys.
  container.querySelector<HTMLElement>('[data-key="b"]')!.click()
  expect(container.querySelector<HTMLElement>('[data-key="a"]')!.getAttribute('aria-selected')).toBe('true')
  setSelected(['b'])
  flush()
  expect(container.querySelector<HTMLElement>('[data-key="b"]')!.getAttribute('aria-selected')).toBe('true')

  // Dynamic disabledKeys and dynamic Show/For items are picked up.
  setDisabled(['b'])
  setShowExtra(true)
  setItems([{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }, { key: 'd', label: 'Delta' }])
  flush()
  await Promise.resolve()

  const bEl = container.querySelector<HTMLElement>('[data-key="b"]')!
  const cEl = container.querySelector<HTMLElement>('[data-key="c"]')!
  const dEl = container.querySelector<HTMLElement>('[data-key="d"]')!
  expect(bEl.getAttribute('aria-disabled')).toBe('true')
  expect(cEl.tabIndex).toBe(-1)
  expect(dEl.tabIndex).toBe(-1)

  latest.mockClear()
  bEl.click()
  expect(latest).not.toHaveBeenCalled()
  cEl.click()
  expect(latest).toHaveBeenCalledExactlyOnceWith('c')

  // Removing and replacing items via Show/For updates the tab stop and removes stale options.
  setShowExtra(false)
  setItems([{ key: 'x', label: 'X-ray' }])
  flush()
  await Promise.resolve()
  const remaining = [...container.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(remaining.map(el => el.dataset.key)).toEqual(['x'])
  expect(remaining[0]!.tabIndex).toBe(0)
})

it('respects closeOnSelect={false} on Menu', () => {
  const onClose = vi.fn()
  const onAction = vi.fn()
  const container = mount(() => (
    <Menu aria-label="View" closeOnSelect={false} onAction={onAction} onClose={onClose}>
      <MenuItem value="grid">Grid</MenuItem>
    </Menu>
  ))
  const item = container.querySelector<HTMLElement>('[role="menuitem"]')!
  item.click()
  expect(onAction).toHaveBeenCalledExactlyOnceWith('grid')
  expect(onClose).not.toHaveBeenCalled()
  expect(press(item, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledExactlyOnceWith('escape')
})

it('creates item JSX slots only once in ListboxItem and MenuItem', () => {
  const startCreated = vi.fn()
  const descCreated = vi.fn()
  const iconCreated = vi.fn()
  const Slot = (props: { onCreate: () => void; text: string }) => {
    props.onCreate()
    return <span>{props.text}</span>
  }
  mount(() => (
    <>
      <Listbox aria-label="Items">
        <ListboxItem
          value="one"
          startContent={<Slot onCreate={startCreated} text="S" />}
          description={<Slot onCreate={descCreated} text="Desc" />}
        >
          One
        </ListboxItem>
      </Listbox>
      <Menu aria-label="Actions">
        <MenuItem
          value="act"
          icon={<Slot onCreate={iconCreated} text="I" />}
        >
          Act
        </MenuItem>
      </Menu>
    </>
  ))
  expect(startCreated).toHaveBeenCalledOnce()
  expect(descCreated).toHaveBeenCalledOnce()
  expect(iconCreated).toHaveBeenCalledOnce()
})

it('synchronizes once per change instead of once per item', async () => {
  const keys = Array.from({ length: 40 }, (_, index) => `item-${index}`)
  const [items, setItems] = createSignal(keys.slice(0, 1))
  const [suffix, setSuffix] = createSignal('')
  const [selected, setSelected] = createSignal(false)
  const update = vi.spyOn(CollectionController.prototype, 'update')
  const container = mount(() => (
    <Listbox label="Many">
      <For each={items()}>
        {value => <ListboxItem value={value} textValue={value + suffix()} selected={selected()}>{value}</ListboxItem>}
      </For>
    </Listbox>
  ))
  const calls = async (change: () => void) => {
    update.mockClear()
    change()
    flush()
    await Promise.resolve()
    return update.mock.calls.length
  }
  expect(await calls(() => setItems(keys))).toBeLessThanOrEqual(4)
  expect(container.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  expect(await calls(() => setSuffix('!'))).toBeLessThanOrEqual(4)
  expect(await calls(() => setSelected(true))).toBeLessThanOrEqual(4)
  expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(40)
  expect(container.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  expect(await calls(() => setItems(keys.slice(1, 2)))).toBeLessThanOrEqual(4)
  expect(container.querySelector<HTMLElement>('[role="option"]')!.tabIndex).toBe(0)
})

it('renders the authored item state before the collection takes over', () => {
  // Server rendering never runs the controller, so a stubbed one leaves the authored HTML visible.
  vi.spyOn(CollectionController.prototype, 'update').mockImplementation(() => {})
  const container = mount(() => (
    <>
      <Listbox label="Fruit"><ListboxItem selected>Apple</ListboxItem></Listbox>
      <Menu label="File"><MenuItem disabled>Delete</MenuItem></Menu>
    </>
  ))
  const state = (role: string, ...names: string[]) => names.map(name => container.querySelector(`[role="${role}"]`)!.getAttribute(name))
  expect(state('option', 'aria-selected', 'data-selected', 'tabindex')).toEqual(['true', 'true', '0'])
  expect(state('menuitem', 'aria-disabled', 'data-disabled', 'tabindex')).toEqual(['true', 'true', '-1'])
})
