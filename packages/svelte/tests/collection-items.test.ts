import { CollectionController } from '@umstack/core'
import { flushSync, mount, tick, unmount } from 'svelte'
import { afterEach, expect, it, vi } from 'vitest'
import CollectionItemsHarness from './CollectionItemsHarness.svelte'

let cleanup = async () => {}
afterEach(async () => { await cleanup(); vi.restoreAllMocks(); document.body.replaceChildren() })

function render(props: Record<string, unknown>) {
  const container = document.createElement('div')
  document.body.append(container)
  const app = mount(CollectionItemsHarness, { target: container, props: props as any })
  flushSync()
  cleanup = () => unmount(app)
  return { container, app }
}

const press = (target: Element, key: string, init: KeyboardEventInit | boolean = false) => {
  const options: KeyboardEventInit = typeof init === 'boolean' ? { repeat: init } : init
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

it.each([
  ['menuitem', 'standalone-menu'],
  ['option', 'standalone-listbox'],
] as const)('activates a focused %s with Enter and Space outside a collection', (role, mode) => {
  const click = vi.fn()
  const { container } = render({ mode, onItemClick: click })
  const [item, disabled] = container.querySelectorAll<HTMLElement>(`[role="${role}"]`)
  expect([press(item!, 'Enter'), press(item!, ' '), press(item!, 'a')]).toEqual([true, true, false])
  expect(click).toHaveBeenCalledTimes(2)
  expect(press(item!, ' ', true)).toBe(true)
  expect(click).toHaveBeenCalledTimes(2)
  expect([press(item!.querySelector('button')!, 'Enter'), press(disabled!, 'Enter')]).toEqual([false, false])
  disabled!.click()
  expect(click).toHaveBeenCalledTimes(2)
})

it('navigates Listbox with arrows, Home, End, skips disabled items, respects loop and ignores modified keys', () => {
  const onAction = vi.fn()
  const onItemAction = vi.fn()
  const onItemClick = vi.fn()
  const onSelectionChange = vi.fn()
  const { container } = render({
    mode: 'listbox-nav',
    onAction,
    onItemAction,
    onItemClick,
    onSelectionChange,
  })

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
  const { container } = render({ mode: 'listbox-rtl' })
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
  const onItemClick = vi.fn()
  const { container } = render({
    mode: 'menu-nav',
    onAction,
    onClose,
    onDisabledClick,
    onItemClick,
  })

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
  expect(onItemClick).toHaveBeenCalledTimes(1)
  expect(onClose).toHaveBeenCalledWith('select')
  expect(open!.getAttribute('aria-checked')).toBe('true')
})

it('supports typeahead, disabledKeys, multi-select range/select-all, and single click activation in Listbox', () => {
  const onSelectionChange = vi.fn()
  const onItemClick = vi.fn()
  const onItemAction = vi.fn()
  const onDisabledClick = vi.fn()
  const { container } = render({
    mode: 'listbox-multi',
    onSelectionChange,
    onItemClick,
    onItemAction,
    onDisabledClick,
  })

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
  ['listbox', 'authored-selected-listbox'],
  ['menu', 'authored-selected-menu'],
] as const)('shows an authored selected item in a %s without a selection mode', (kind, mode) => {
  const { container } = render({ mode })
  const [list, grid] = [...container.querySelectorAll<HTMLElement>('[data-collection-item]')]
  expect([list!.dataset.selected, grid!.dataset.selected]).toEqual(['true', undefined])
  expect(list!.getAttribute('aria-selected')).toBe(kind === 'listbox' ? 'true' : null)
  expect(list!.hasAttribute('aria-checked')).toBe(false)
})

it('calls the latest callbacks when only handlers change', async () => {
  const first = vi.fn()
  const latest = vi.fn()
  const { container, app } = render({ mode: 'latest-callbacks', onAction: first })
  app.setAction(latest)
  flushSync()
  await tick()
  container.querySelector<HTMLElement>('[role="option"]')!.click()
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledExactlyOnceWith('a')
})

it('supports bind:selectedKeys and picks up in-place reactive mutations of selection, disabledKeys, and items', async () => {
  const { container, app } = render({ mode: 'reactive-mutations' })
  const option = (key: string) => container.querySelector<HTMLElement>(`[data-key="${key}"]`)!
  expect(option('apple').getAttribute('aria-selected')).toBe('true')

  option('banana').click()
  flushSync()
  await tick()
  expect(app.getSelected()).toEqual(['apple', 'banana'])
  expect(option('banana').getAttribute('aria-selected')).toBe('true')

  app.mutateInPlace()
  flushSync()
  await tick()
  expect(option('cherry').getAttribute('aria-selected')).toBe('true')
  expect(option('banana').getAttribute('aria-disabled')).toBe('true')

  app.replaceFirstItem()
  flushSync()
  await tick()
  expect(option('apricot').textContent?.trim()).toBe('Apricot')
  expect(option('apricot').getAttribute('aria-selected')).toBe('true')
})

it('supports Menu closeOnSelect={false}, menuitemcheckbox role, and bind:selectedKeys', async () => {
  const onClose = vi.fn()
  const { container, app } = render({ mode: 'menu-keep-open', onClose })
  const [apple, banana] = [...container.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')]
  expect(apple!.getAttribute('aria-checked')).toBe('true')
  expect(banana!.getAttribute('aria-checked')).toBe('false')

  banana!.click()
  flushSync()
  await tick()
  expect(app.getSelected()).toEqual(['apple', 'banana'])
  expect(banana!.getAttribute('aria-checked')).toBe('true')
  expect(onClose).not.toHaveBeenCalled()

  expect(press(banana!, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledExactlyOnceWith('escape')
})

it('synchronizes once per change instead of once per item', async () => {
  const update = vi.spyOn(CollectionController.prototype, 'update')
  const { container, app } = render({ mode: 'reactive-mutations' })
  for (const count of [40, 1]) {
    update.mockClear()
    ;(app as unknown as { setItemCount: (count: number) => void }).setItemCount(count)
    flushSync()
    await tick()
    expect(update.mock.calls.length).toBeLessThanOrEqual(4)
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(count)
    expect(container.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  }
})
