import { afterEach, describe, expect, it, vi } from 'vitest'
import { pressEscape } from './support/native-dialog.js'
import { pointerDrag } from './support/pointer.js'
import { SwipeActionsController, type SwipeActionsOptions } from '../swipe-actions.js'

let controller: SwipeActionsController

afterEach(() => {
  controller.disconnect()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('dir')
})

const defaults: SwipeActionsOptions = {
  leadingActions: [{ id: 'pin', label: 'Pin' }],
  trailingActions: [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }],
}

function mount(initial: SwipeActionsOptions = {}) {
  document.body.innerHTML = '<div id="row"><div class="swipe-actions-content"><a href="#x">Row</a></div></div><button id="page">Page</button>'
  const root = document.querySelector<HTMLElement>('#row')!
  let options = { ...defaults, ...initial }
  controller = new SwipeActionsController(root, () => options)
  controller.connect()
  const find = <T extends HTMLElement = HTMLButtonElement>(selector: string) => document.querySelector<T>(selector)!
  // jsdom has no layout: give the trays the widths that CSS would.
  for (const [selector, width] of [['.swipe-actions-leading', 80], ['.swipe-actions-trailing', 160]] as const) {
    Object.defineProperty(find(selector), 'offsetWidth', { configurable: true, value: width })
  }
  return {
    root, find,
    surface: find('.swipe-actions-surface'),
    more: find('.swipe-actions-menu-trigger'),
    menu: find('[role="menu"]'),
    menuItems: () => [...root.querySelectorAll<HTMLElement>('[role="menuitem"]')],
    update(next: SwipeActionsOptions = {}) { options = { ...options, ...next }; controller.sync() },
  }
}

const state = () => [controller.state.side, controller.state.offset]

describe('SwipeActionsController', () => {
  it('opens a tray to its real width with a finger, in both directions', () => {
    const { surface } = mount()
    pointerDrag(surface, [[200, 20], [180, 20], [120, 22]])
    expect(state()).toEqual(['trailing', -160])
    // The next swipe back only closes it.
    pointerDrag(surface, [[100, 20], [130, 20], [270, 20]])
    expect(state()).toEqual(['none', 0])
    pointerDrag(surface, [[100, 20], [130, 20], [300, 20]])
    expect(state()).toEqual(['leading', 80])
    pointerDrag(surface, [[200, 20], [190, 20], [170, 20]])
    expect(state()).toEqual(['none', 0])
  })

  it('follows the reading direction', () => {
    document.documentElement.dir = 'rtl'
    const { surface } = mount()
    pointerDrag(surface, [[100, 20], [120, 20], [200, 20]])
    expect(state()).toEqual(['trailing', -160])
  })

  it.each([
    ['scrolling', [[200, 20], [198, 60], [80, 120]], {}],
    ['a mouse, which selects text', [[200, 20], [180, 20], [80, 20]], { type: 'mouse' }],
    ['a swipe that the browser took over', [[200, 20], [180, 20], [80, 20]], { end: 'pointercancel' }],
  ] as const)('ignores %s', (_name, points, options) => {
    const { root, surface } = mount()
    pointerDrag(surface, points, options)
    expect(state()).toEqual(['none', 0])
    expect(root.dataset.swiping).toBeUndefined()
  })

  it('captures the finger only after it moved sideways', () => {
    const { surface } = mount()
    const capture = surface.setPointerCapture = vi.fn()
    pointerDrag(surface, [[200, 20], [200, 60]])
    expect(capture).not.toHaveBeenCalled()
  })

  it('keeps hidden trays out of reach and closes an open one on Escape or a press elsewhere', () => {
    const { surface, find, more } = mount()
    const tray = find('.swipe-actions-trailing')
    const swipe = () => pointerDrag(surface, [[200, 20], [180, 20], [80, 20]])
    expect(tray.hasAttribute('inert')).toBe(true)
    swipe()
    expect(tray.hasAttribute('inert')).toBe(false)
    find('.swipe-actions-trailing button').focus()
    pressEscape()
    expect(state()).toEqual(['none', 0])
    expect(document.activeElement).toBe(more)

    swipe()
    for (const type of ['pointerdown', 'pointerup']) find('#page').dispatchEvent(new PointerEvent(type, { bubbles: true }))
    expect(state()).toEqual(['none', 0])
  })

  it('offers the same actions in a menu with a name, and gives focus back after one', () => {
    const onAction = vi.fn()
    const { more, menu, menuItems, find, surface } = mount({ onAction, menuLabel: 'Дії з листом' })
    more.click()
    expect(menuItems().map(node => node.textContent)).toEqual(['Pin', 'Archive', 'Delete'])
    expect(menu.getAttribute('aria-label')).toBe('Дії з листом')
    menuItems()[2]!.click()
    expect(document.activeElement).toBe(more)
    pointerDrag(surface, [[200, 20], [180, 20], [80, 20]])
    const button = find('.swipe-actions-trailing [data-swipe-action="archive"]')
    button.focus()
    button.click()
    expect(state()).toEqual(['none', 0])
    expect(document.activeElement).toBe(more)
    expect(onAction.mock.calls.map(([id]) => id)).toEqual(['delete', 'archive'])
  })

  it('keeps the open menu and its focus when the owner renders again', () => {
    const { more, menuItems, update } = mount()
    more.click()
    const first = menuItems()[0]
    expect(document.activeElement).toBe(first)
    update({ trailingActions: structuredClone(defaults.trailingActions) })
    expect(document.activeElement).toBe(first)
  })
})
