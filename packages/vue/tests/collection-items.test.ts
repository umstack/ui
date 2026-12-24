import { CollectionController } from '@umstack/core'
import { createApp, h, nextTick, ref, type VNode } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Listbox from '../src/Listbox.vue'
import ListboxItem from '../src/ListboxItem.vue'
import ListboxSection from '../src/ListboxSection.vue'
import Menu from '../src/Menu.vue'
import MenuItem from '../src/MenuItem.vue'
import MenuSection from '../src/MenuSection.vue'

let cleanup = () => {}
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }))
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren() })

function mount(render: () => VNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render })
  app.mount(container)
  // Vue drops a bubbling event fired in the same millisecond its listener was attached.
  vi.advanceTimersByTime(1)
  cleanup = () => app.unmount()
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
] as const)('activates a focused %s with Enter and Space outside a collection', (role, Item) => {
  const click = vi.fn()
  const container = mount(() => h('div', [
    h(Item, { onClick: click }, { default: () => ['Rename ', h('button', { type: 'button' }, 'Help')] }),
    h(Item, { disabled: true, onClick: click }, { default: () => 'Delete' }),
  ]))
  const [item, disabled] = container.querySelectorAll<HTMLElement>(`[role="${role}"]`)
  expect([press(item!, 'Enter'), press(item!, ' '), press(item!, 'a')]).toEqual([true, true, false])
  expect(click).toHaveBeenCalledTimes(2)
  expect(press(item!, ' ', true)).toBe(true)
  expect(click).toHaveBeenCalledTimes(2)
  // The nested control handles its own keys, and a disabled item stays inert.
  expect([press(item!.querySelector('button')!, 'Enter'), press(disabled!, 'Enter')]).toEqual([false, false])
  disabled!.click()
  expect(click).toHaveBeenCalledTimes(2)
})

it('navigates Listbox with arrows, Home, End, skips disabled items, respects loop and ignores modified keys', () => {
  const onAction = vi.fn()
  const onItemAction = vi.fn()
  const onItemClick = vi.fn()
  const onSelectionChange = vi.fn()
  const container = mount(() => h(Listbox, {
    label: 'Fruit',
    selectionMode: 'single',
    onAction,
    onSelectionChange,
  }, {
    default: () => h(ListboxSection, { title: 'Available' }, {
      default: () => [
        h(ListboxItem, { value: 'apple', onAction: onItemAction, onClick: onItemClick }, { default: () => 'Apple' }),
        h(ListboxItem, { value: 'banana', disabled: true, onClick: onItemClick }, { default: () => 'Banana' }),
        h(ListboxItem, { value: 'cherry' }, { default: () => 'Cherry' }),
      ],
    }),
  }))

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
  const container = mount(() => h('div', { dir: 'rtl' }, [
    h(Listbox, { 'aria-label': 'Steps', orientation: 'horizontal', loop: false }, {
      default: () => [
        h(ListboxItem, { value: 'one' }, { default: () => 'One' }),
        h(ListboxItem, { value: 'two' }, { default: () => 'Two' }),
        h(ListboxItem, { value: 'three' }, { default: () => 'Three' }),
      ],
    }),
  ]))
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
  const container = mount(() => h(Menu, {
    'aria-label': 'File',
    selectionMode: 'single',
    onAction,
    onClose,
  }, {
    default: () => h(MenuSection, { title: 'Actions' }, {
      default: () => [
        h(MenuItem, { value: 'open', onClick: onEnabledClick }, { default: () => 'Open' }),
        h(MenuItem, { value: 'share', disabled: true, onClick: onDisabledClick }, { default: () => 'Share' }),
        h(MenuItem, { value: 'delete' }, { default: () => 'Delete' }),
      ],
    }),
  }))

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
  const container = mount(() => h(Listbox, {
    'aria-label': 'Cities',
    selectionMode: 'multiple',
    disabledKeys: ['odesa'],
    onSelectionChange,
  }, {
    default: () => [
      h(ListboxItem, { value: 'kyiv', onClick: onItemClick, onAction: onItemAction }, { default: () => 'Kyiv' }),
      h(ListboxItem, { value: 'lviv' }, { default: () => 'Lviv' }),
      h(ListboxItem, { value: 'odesa', onClick: onDisabledClick }, { default: () => 'Odesa' }),
      h(ListboxItem, { value: 'kharkiv' }, { default: () => 'Kharkiv' }),
    ],
  }))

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
  const container = mount(() => h(Root, { 'aria-label': 'Views' }, {
    default: () => [
      h(Item, { selected: true }, { default: () => 'List' }),
      h(Item, {}, { default: () => 'Grid' }),
    ],
  }))
  const [list, grid] = [...container.querySelectorAll<HTMLElement>('[data-collection-item]')]
  expect([list!.dataset.selected, grid!.dataset.selected]).toEqual(['true', undefined])
  expect(list!.getAttribute('aria-selected')).toBe(kind === 'listbox' ? 'true' : null)
  expect(list!.hasAttribute('aria-checked')).toBe(false)
})

it('calls the latest callbacks when only handlers change', async () => {
  const first = vi.fn()
  const latest = vi.fn()
  const handler = ref(first)
  const container = mount(() => h(Listbox, {
    'aria-label': 'Letters',
    onAction: handler.value,
  }, {
    default: () => h(ListboxItem, { value: 'a' }, { default: () => 'Alpha' }),
  }))

  handler.value = latest
  await nextTick()
  container.querySelector<HTMLElement>('[role="option"]')!.click()
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledExactlyOnceWith('a')
})

it('supports v-model:selectedKeys and picks up in-place reactive mutations of selection, disabledKeys, and items', async () => {
  const selected = ref<string[]>(['apple'])
  const disabledKeys = ref<string[]>([])
  const items = ref([
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
  ])
  const container = mount(() => h(Listbox, {
    'aria-label': 'Fruit',
    selectionMode: 'multiple',
    selectedKeys: selected.value,
    'onUpdate:selectedKeys': (next: string[]) => { selected.value = next },
    disabledKeys: disabledKeys.value,
  }, {
    default: () => items.value.map(item =>
      h(ListboxItem, { key: item.value, value: item.value }, { default: () => item.label }),
    ),
  }))

  const option = (key: string) => container.querySelector<HTMLElement>(`[data-key="${key}"]`)!
  expect(option('apple').getAttribute('aria-selected')).toBe('true')

  // v-model updates parent ref on user click.
  option('banana').click()
  await nextTick()
  expect(selected.value).toEqual(['apple', 'banana'])
  expect(option('banana').getAttribute('aria-selected')).toBe('true')

  // In-place array push to items + selected + disabledKeys.
  items.value.push({ value: 'cherry', label: 'Cherry' })
  selected.value.push('cherry')
  disabledKeys.value.push('banana')
  await nextTick()

  expect(option('cherry').getAttribute('aria-selected')).toBe('true')
  expect(option('banana').getAttribute('aria-disabled')).toBe('true')

  // In-place item replacement updates DOM and controller metadata.
  items.value[0] = { value: 'apricot', label: 'Apricot' }
  selected.value[0] = 'apricot'
  await nextTick()
  expect(option('apricot').textContent).toBe('Apricot')
  expect(option('apricot').getAttribute('aria-selected')).toBe('true')
})

it('supports Menu closeOnSelect=false, menuitemcheckbox role, v-model:selectedKeys, and controlled rejection', async () => {
  const onClose = vi.fn()
  const selected = ref<string[]>(['apple'])
  const container = mount(() => h(Menu, {
    'aria-label': 'Columns',
    selectionMode: 'multiple',
    closeOnSelect: false,
    selectedKeys: selected.value,
    'onUpdate:selectedKeys': (next: string[]) => { selected.value = next },
    onClose,
  }, {
    default: () => [
      h(MenuItem, { value: 'apple' }, { default: () => 'Apple' }),
      h(MenuItem, { value: 'banana' }, { default: () => 'Banana' }),
    ],
  }))

  const [apple, banana] = [...container.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')]
  expect(apple!.getAttribute('aria-checked')).toBe('true')
  expect(banana!.getAttribute('aria-checked')).toBe('false')

  banana!.click()
  await nextTick()
  expect(selected.value).toEqual(['apple', 'banana'])
  expect(banana!.getAttribute('aria-checked')).toBe('true')
  expect(onClose).not.toHaveBeenCalled()

  expect(press(banana!, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledExactlyOnceWith('escape')

  // Controlled rejection: parent ignores selectionChange, selection stays unchanged.
  cleanup()
  const rejected = vi.fn()
  const locked = mount(() => h(Listbox, {
    'aria-label': 'Locked',
    selectionMode: 'single',
    selectedKeys: ['apple'],
    onSelectionChange: rejected,
  }, {
    default: () => [
      h(ListboxItem, { value: 'apple' }, { default: () => 'Apple' }),
      h(ListboxItem, { value: 'banana' }, { default: () => 'Banana' }),
    ],
  }))
  const [lockedApple, lockedBanana] = [...locked.querySelectorAll<HTMLElement>('[role="option"]')]
  lockedBanana!.click()
  await nextTick()
  expect(rejected).toHaveBeenCalledExactlyOnceWith(['banana'])
  expect(lockedApple!.getAttribute('aria-selected')).toBe('true')
  expect(lockedBanana!.getAttribute('aria-selected')).toBe('false')
})

it('synchronizes once per change instead of once per item', async () => {
  const keys = Array.from({ length: 40 }, (_, index) => `item-${index}`)
  const items = ref(keys.slice(0, 1))
  const suffix = ref('')
  const update = vi.spyOn(CollectionController.prototype, 'update')
  const container = mount(() => h(Listbox, { label: 'Many' }, {
    default: () => items.value.map(value => h(ListboxItem, { key: value, value }, { default: () => value + suffix.value })),
  }))
  const calls = async (change: () => void) => {
    update.mockClear()
    change()
    await nextTick()
    await Promise.resolve()
    return update.mock.calls.length
  }
  expect(await calls(() => { items.value = keys })).toBeLessThanOrEqual(4)
  expect(container.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  expect(await calls(() => { suffix.value = '!' })).toBeLessThanOrEqual(4)
  expect(await calls(() => { items.value = keys.slice(0, 1) })).toBeLessThanOrEqual(4)
})
