import '@angular/compiler'
import { CollectionController } from '@umstack/core'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { afterEach, expect, it, vi } from 'vitest'
import { UmListbox, UmListboxItem, UmListboxSection } from '../dist/listbox.js'
import { UmMenu, UmMenuItem, UmMenuSection } from '../dist/menu.js'

const cleanups: Array<() => void> = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

async function renderHost<T>(component: new () => T) {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const host = document.createElement('div')
  document.body.append(host)
  const ref = createComponent(component, { environmentInjector: app.injector, hostElement: host })
  app.attachView(ref.hostView)
  cleanups.push(() => { ref.destroy(); app.destroy() })
  app.tick()
  return { app, host, instance: ref.instance }
}

const press = (target: Element, key: string, init: KeyboardEventInit | boolean = false) => {
  const options: KeyboardEventInit = typeof init === 'boolean' ? { repeat: init } : init
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

it('activates standalone UmListboxItem and UmMenuItem with Enter and Space and keeps disabled inert', async () => {
  const click = vi.fn()
  class Host { click = click }
  Component({
    standalone: true,
    imports: [UmListboxItem, UmMenuItem],
    template: `
      <um-menu-item (click)="click('menu')">Rename <button type="button">Help</button></um-menu-item>
      <um-menu-item [disabled]="true" (click)="click('disabled-menu')">Delete</um-menu-item>
      <um-listbox-item (click)="click('option')">Apple</um-listbox-item>
      <um-listbox-item [disabled]="true" (click)="click('disabled-option')">Banana</um-listbox-item>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const [menuItem, disabledMenu] = host.querySelectorAll<HTMLElement>('[role="menuitem"]')
  const [option, disabledOption] = host.querySelectorAll<HTMLElement>('[role="option"]')

  expect([press(menuItem!, 'Enter'), press(menuItem!, ' '), press(menuItem!, 'a')]).toEqual([true, true, false])
  expect(press(menuItem!, ' ', true)).toBe(true)
  expect([press(menuItem!.querySelector('button')!, 'Enter'), press(disabledMenu!, 'Enter')]).toEqual([false, false])
  expect([press(option!, 'Enter'), press(disabledOption!, 'Enter')]).toEqual([true, false])
  disabledMenu!.click()
  disabledOption!.click()
  expect(click.mock.calls).toEqual([['menu'], ['menu'], ['option']])
})

it('navigates UmListbox with arrows, Home, End, skips disabled items, respects loop and ignores modified keys', async () => {
  const onAction = vi.fn()
  const onItemAction = vi.fn()
  const onItemClick = vi.fn()
  const onSelectionChange = vi.fn()
  class Host {
    onAction = onAction
    onItemAction = onItemAction
    onItemClick = onItemClick
    onSelectionChange = onSelectionChange
  }
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxSection, UmListboxItem],
    template: `
      <um-listbox
        aria-label="Fruit"
        selectionMode="single"
        (action)="onAction($event)"
        (selectedKeysChange)="onSelectionChange($event)"
      >
        <um-listbox-section title="Available">
          <um-listbox-item value="apple" (action)="onItemAction($event)" (click)="onItemClick()">Apple</um-listbox-item>
          <um-listbox-item value="banana" [disabled]="true" (click)="onItemClick()">Banana</um-listbox-item>
          <um-listbox-item value="cherry">Cherry</um-listbox-item>
        </um-listbox-section>
      </um-listbox>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const [apple, banana, cherry] = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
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

it('navigates horizontal UmListbox in RTL and stops at boundaries when loop is false', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem],
    template: `
      <div dir="rtl">
        <um-listbox aria-label="Steps" orientation="horizontal" [loop]="false">
          <um-listbox-item value="one">One</um-listbox-item>
          <um-listbox-item value="two">Two</um-listbox-item>
          <um-listbox-item value="three">Three</um-listbox-item>
        </um-listbox>
      </div>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const listbox = host.querySelector<HTMLElement>('[role="listbox"]')!
  vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => ({
    direction: el === listbox ? 'rtl' : 'ltr',
  }) as CSSStyleDeclaration)

  const [one, two, three] = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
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

it('navigates UmMenu with arrows, Home, End, keeps disabled items focusable without activating, and emits close requests', async () => {
  const onAction = vi.fn()
  const onClose = vi.fn()
  const onDisabledClick = vi.fn()
  const onEnabledClick = vi.fn()
  class Host {
    onAction = onAction
    onClose = onClose
    onDisabledClick = onDisabledClick
    onEnabledClick = onEnabledClick
  }
  Component({
    standalone: true,
    imports: [UmMenu, UmMenuSection, UmMenuItem],
    template: `
      <um-menu aria-label="File" selectionMode="single" (action)="onAction($event)" (close)="onClose($event)">
        <um-menu-section title="Actions">
          <um-menu-item value="open" (click)="onEnabledClick()">Open</um-menu-item>
          <um-menu-item value="share" [disabled]="true" (click)="onDisabledClick()">Share</um-menu-item>
          <um-menu-item value="delete">Delete</um-menu-item>
        </um-menu-section>
      </um-menu>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const [open, share, del] = [...host.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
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

it('supports typeahead, disabledKeys, multi-select range/select-all, and single click activation in UmListbox', async () => {
  const onSelectionChange = vi.fn()
  const onItemClick = vi.fn()
  const onItemAction = vi.fn()
  const onDisabledClick = vi.fn()
  class Host {
    disabledKeys = ['odesa']
    onSelectionChange = onSelectionChange
    onItemClick = onItemClick
    onItemAction = onItemAction
    onDisabledClick = onDisabledClick
  }
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem],
    template: `
      <um-listbox
        aria-label="Cities"
        selectionMode="multiple"
        [disabledKeys]="disabledKeys"
        (selectedKeysChange)="onSelectionChange($event)"
      >
        <um-listbox-item value="kyiv" (click)="onItemClick()" (action)="onItemAction($event)">Kyiv</um-listbox-item>
        <um-listbox-item value="lviv">Lviv</um-listbox-item>
        <um-listbox-item value="odesa" (click)="onDisabledClick()">Odesa</um-listbox-item>
        <um-listbox-item value="kharkiv">Kharkiv</um-listbox-item>
      </um-listbox>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const [kyiv, lviv, odesa, kharkiv] = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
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

it('shows an authored selected item in UmListbox and UmMenu without a selection mode', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem, UmMenu, UmMenuItem],
    template: `
      <um-listbox aria-label="Views">
        <um-listbox-item [selected]="true">List</um-listbox-item>
        <um-listbox-item>Grid</um-listbox-item>
      </um-listbox>
      <um-menu aria-label="Views">
        <um-menu-item [selected]="true">List</um-menu-item>
        <um-menu-item>Grid</um-menu-item>
      </um-menu>
    `,
  })(Host)

  const { host } = await renderHost(Host)
  const [lbList, lbGrid] = [...host.querySelectorAll<HTMLElement>('um-listbox [data-collection-item]')]
  expect([lbList!.dataset.selected, lbGrid!.dataset.selected]).toEqual(['true', undefined])
  expect(lbList!.getAttribute('aria-selected')).toBe('true')
  expect(lbList!.hasAttribute('aria-checked')).toBe(false)

  const [mList, mGrid] = [...host.querySelectorAll<HTMLElement>('um-menu [data-collection-item]')]
  expect([mList!.dataset.selected, mGrid!.dataset.selected]).toEqual(['true', undefined])
  expect(mList!.getAttribute('aria-selected')).toBeNull()
  expect(mList!.hasAttribute('aria-checked')).toBe(false)
})

it('supports two-way [(selectedKeys)], uncontrolled mode, dynamic disabledKeys, and @if/@for items', async () => {
  class Host {
    selected = signal<string[]>(['a'])
    disabled = signal<string[]>([])
    items = signal([{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }])
    showExtra = signal(false)
    actionHandler = vi.fn()
  }
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem],
    template: `
      <um-listbox
        aria-label="Letters"
        selectionMode="single"
        [(selectedKeys)]="selected"
        [disabledKeys]="disabled()"
        (action)="actionHandler($event)"
      >
        @for (item of items(); track item.key) {
          <um-listbox-item [value]="item.key">{{ item.label }}</um-listbox-item>
        }
        @if (showExtra()) {
          <um-listbox-item value="c">Gamma</um-listbox-item>
        }
      </um-listbox>
    `,
  })(Host)

  const { app, host, instance } = await renderHost(Host)
  expect(host.querySelector<HTMLElement>('[data-key="a"]')!.getAttribute('aria-selected')).toBe('true')

  // Two-way [(selectedKeys)] updates signal and DOM.
  host.querySelector<HTMLElement>('[data-key="b"]')!.click()
  app.tick()
  expect(instance.selected()).toEqual(['b'])
  expect(host.querySelector<HTMLElement>('[data-key="b"]')!.getAttribute('aria-selected')).toBe('true')

  // Swapping handler calls latest handler.
  const latest = vi.fn()
  instance.actionHandler = latest
  host.querySelector<HTMLElement>('[data-key="a"]')!.click()
  app.tick()
  expect(latest).toHaveBeenCalledExactlyOnceWith('a')

  // Dynamic disabledKeys and @if/@for items are picked up.
  instance.disabled.set(['b'])
  instance.showExtra.set(true)
  instance.items.set([{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }, { key: 'd', label: 'Delta' }])
  app.tick()
  await Promise.resolve()

  const bEl = host.querySelector<HTMLElement>('[data-key="b"]')!
  const cEl = host.querySelector<HTMLElement>('[data-key="c"]')!
  const dEl = host.querySelector<HTMLElement>('[data-key="d"]')!
  expect(bEl.getAttribute('aria-disabled')).toBe('true')
  expect(cEl.tabIndex).toBe(-1)
  expect(dEl.tabIndex).toBe(-1)

  latest.mockClear()
  bEl.click()
  expect(latest).not.toHaveBeenCalled()
  cEl.click()
  app.tick()
  expect(latest).toHaveBeenCalledExactlyOnceWith('c')
  expect(instance.selected()).toEqual(['c'])

  // Removing and replacing items via @if/@for updates the tab stop cleanly.
  instance.showExtra.set(false)
  instance.items.set([{ key: 'x', label: 'X-ray' }])
  app.tick()
  await Promise.resolve()
  const remaining = [...host.querySelectorAll<HTMLElement>('[role="option"]')]
  expect(remaining.map(el => el.dataset.key)).toEqual(['x'])
  expect(remaining[0]!.tabIndex).toBe(0)
})

it('supports controlled owner rejection and closeOnSelect=false on UmMenu', async () => {
  const onSelectionChange = vi.fn()
  const onClose = vi.fn()
  class Host {
    locked = ['a']
    onSelectionChange = onSelectionChange
    onClose = onClose
  }
  Component({
    standalone: true,
    imports: [UmMenu, UmMenuItem],
    template: `
      <um-menu
        aria-label="Mode"
        selectionMode="single"
        [selectedKeys]="locked"
        [closeOnSelect]="false"
        (selectedKeysChange)="onSelectionChange($event)"
        (close)="onClose($event)"
      >
        <um-menu-item value="a">Alpha</um-menu-item>
        <um-menu-item value="b">Beta</um-menu-item>
      </um-menu>
    `,
  })(Host)

  const { app, host } = await renderHost(Host)
  const [a, b] = [...host.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  expect(a!.getAttribute('aria-checked')).toBe('true')
  b!.click()
  app.tick()
  expect(onSelectionChange).toHaveBeenCalledExactlyOnceWith(['b'])
  expect(a!.getAttribute('aria-checked')).toBe('true')
  expect(b!.getAttribute('aria-checked')).toBe('false')
  expect(onClose).not.toHaveBeenCalled()
  expect(press(b!, 'Escape')).toBe(true)
  expect(onClose).toHaveBeenCalledExactlyOnceWith('escape')
})

it('synchronizes once per change instead of once per item', async () => {
  const keys = Array.from({ length: 40 }, (_, index) => `item-${index}`)
  class Host {
    readonly items = signal(keys.slice(0, 1))
    readonly suffix = signal('')
    readonly selected = signal(false)
  }
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem],
    template: `
      <um-listbox label="Many">
        @for (item of items(); track item) {
          <um-listbox-item [value]="item" [textValue]="item + suffix()" [selected]="selected()">{{ item }}</um-listbox-item>
        }
      </um-listbox>
    `,
  })(Host)
  const update = vi.spyOn(CollectionController.prototype, 'update')
  const { app, host, instance } = await renderHost(Host)
  const calls = async (change: () => void) => {
    update.mockClear()
    change()
    app.tick()
    await Promise.resolve()
    return update.mock.calls.length
  }
  expect(await calls(() => instance.items.set(keys))).toBeLessThanOrEqual(4)
  expect(host.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  expect(await calls(() => instance.suffix.set('!'))).toBeLessThanOrEqual(4)
  expect(await calls(() => instance.selected.set(true))).toBeLessThanOrEqual(4)
  expect(host.querySelectorAll('[aria-selected="true"]')).toHaveLength(40)
  expect(host.querySelectorAll('[role="option"][tabindex="0"]')).toHaveLength(1)
  expect(await calls(() => instance.items.set(keys.slice(1, 2)))).toBeLessThanOrEqual(4)
  expect(host.querySelector<HTMLElement>('[role="option"]')!.tabIndex).toBe(0)
})

it('renders the authored item state before the collection takes over', async () => {
  class Host {}
  Component({
    standalone: true,
    imports: [UmListbox, UmListboxItem, UmMenu, UmMenuItem],
    template: `
      <um-listbox label="Fruit"><um-listbox-item [selected]="true">Apple</um-listbox-item></um-listbox>
      <um-menu label="File"><um-menu-item [disabled]="true">Delete</um-menu-item></um-menu>
    `,
  })(Host)
  // Server rendering never runs the controller, so a stubbed one leaves the authored HTML visible.
  vi.spyOn(CollectionController.prototype, 'update').mockImplementation(() => {})
  const { host } = await renderHost(Host)
  const state = (role: string, ...names: string[]) => names.map(name => host.querySelector(`[role="${role}"]`)!.getAttribute(name))
  expect(state('option', 'aria-selected', 'data-selected', 'tabindex')).toEqual(['true', 'true', '0'])
  expect(state('menuitem', 'aria-disabled', 'data-disabled', 'tabindex')).toEqual(['true', 'true', '-1'])
})
