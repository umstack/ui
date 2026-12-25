// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildTabBarView, reorderTabBarItems, TabBarController, type TabBarItem, type TabBarOptions } from '../index.js'

const items: TabBarItem[] = [
  { value: 'pin', label: 'Home', pinned: true },
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
]

let controller: TabBarController | undefined

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  controller?.disconnect()
  document.body.replaceChildren()
  vi.useRealTimers()
})

/** The smallest adapter: it writes the view as plain elements after every change. */
function mount(initial: TabBarOptions) {
  let options = initial
  let value = initial.defaultValue
  let open = false
  const root = document.createElement('div')
  document.body.append(root)
  const make = (tag: string, className: string, data: Record<string, string> = {}, ...children: Node[]) => {
    const element = document.createElement(tag)
    element.className = className
    Object.assign(element.dataset, data)
    element.append(...children)
    return element
  }
  const render = () => {
    const view = buildTabBarView(options, options.value ?? value)
    const list = make('div', 'tab-bar-list', {}, ...view.entries.map(entry => {
      const id = { value: entry.item.value }
      const wrap = make('div', 'tab-bar-entry', id, make('button', 'tab-bar-tab', id))
      wrap.hidden = entry.hidden
      return wrap
    }))
    list.setAttribute('role', 'tablist')
    const menu = make('div', 'tab-bar-more-menu', {}, ...view.overflow.map(entry =>
      make('div', 'tab-bar-more-row', { value: entry.item.value }, make('button', 'tab-bar-more-item', { value: entry.item.value }))))
    menu.hidden = !open
    const more = make('div', 'tab-bar-more', {}, make('button', 'tab-bar-more-trigger'), menu)
    more.hidden = view.overflow.length === 0
    root.replaceChildren(list, more)
    controller?.sync()
  }
  render()
  controller = new TabBarController({
    root,
    getOptions: () => options,
    getValue: () => value,
    setValue: next => { value = next; render() },
    onVisibleCountChange: () => {},
    onMenuOpenChange: next => { open = next; render() },
    onSelect: (item, event) => options.onSelect?.(item.value, item, event),
    onClose: item => options.onClose?.(item.value, item),
    onAdd: () => {},
    onReorder: event => options.onReorder?.(event),
  })
  controller.connect()
  const find = (kind: string, id: string) => root.querySelector<HTMLElement>(`.tab-bar-${kind}[data-value="${id}"]`)!
  return {
    root,
    find,
    value: () => value,
    update: (next: Partial<TabBarOptions>) => { options = { ...options, ...next }; render() },
    announced: () => {
      vi.runOnlyPendingTimers()
      return [...document.querySelectorAll('[aria-live]')].map(region => region.textContent).join('')
    },
    press: (target: Element, key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      target.dispatchEvent(event)
      return event
    },
  }
}

describe('TabBarController', () => {
  it('announces a closed tab only after the owner removes it', () => {
    const bar = mount({ items, defaultValue: 'a', closable: true, onClose: () => {} })
    bar.press(bar.find('tab', 'a'), 'Delete')
    expect(bar.announced()).toBe('')
    expect(bar.value()).toBe('a')

    bar.update({ items: items.filter(item => item.value !== 'a') })
    expect(bar.announced()).toBe('Closed Alpha')
    expect(bar.value()).toBe('b')
  })

  it('announces a move only after the owner makes it, and keeps focus on the moved tab', () => {
    const onReorder = vi.fn()
    const bar = mount({ items, defaultValue: 'a', reorderable: true, onReorder })
    bar.find('tab', 'a').focus()
    bar.press(bar.find('tab', 'a'), 'ArrowRight', { altKey: true })
    expect(onReorder).toHaveBeenCalledWith({ value: 'a', fromIndex: 1, toIndex: 2 })
    expect(bar.announced()).toBe('')

    bar.update({ items: reorderTabBarItems(items, 1, 2) })
    expect(bar.announced()).toBe('Moved Alpha to position 3 of 4')
    expect(document.activeElement).toBe(bar.find('tab', 'a'))
  })

  it('stops Alt+Arrow at the pinned tabs without going back in the browser history', () => {
    const onReorder = vi.fn()
    const bar = mount({ items, defaultValue: 'a', reorderable: true, onReorder })
    expect(bar.press(bar.find('tab', 'a'), 'ArrowLeft', { altKey: true }).defaultPrevented).toBe(true)
    expect(onReorder).not.toHaveBeenCalled()
  })

  it('drops a dragged tab after the pinned ones, not among them', () => {
    const onReorder = vi.fn()
    const bar = mount({ items, defaultValue: 'a', reorderable: true, onReorder })
    bar.find('entry', 'c').dispatchEvent(new Event('dragstart', { bubbles: true }))
    bar.find('entry', 'pin').dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    expect(onReorder).toHaveBeenCalledWith({ value: 'c', fromIndex: 3, toIndex: 1 })
  })

  it('closes a tab from the menu and moves on to the next one, then back to the row', () => {
    let left = items
    const bar = mount({
      items,
      defaultValue: 'pin',
      maxVisible: 2,
      closable: true,
      onClose: value => {
        left = left.filter(item => item.value !== value)
        bar.update({ items: left })
      },
    })
    bar.root.querySelector<HTMLElement>('.tab-bar-more-trigger')!.click()
    expect(document.activeElement).toBe(bar.find('more-item', 'b'))
    bar.press(bar.find('more-item', 'b'), 'Delete')
    expect(document.activeElement).toBe(bar.find('more-item', 'c'))
    bar.press(bar.find('more-item', 'c'), 'Delete')
    expect(bar.root.querySelector<HTMLElement>('.tab-bar-more-menu')!.hidden).toBe(true)
    expect(document.activeElement).toBe(bar.find('tab', 'pin'))
  })

  it('leaves Escape alone when something above it has used it', () => {
    const bar = mount({ items, maxVisible: 2 })
    bar.root.querySelector<HTMLElement>('.tab-bar-more-trigger')!.click()
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    escape.preventDefault()
    document.body.dispatchEvent(escape)
    expect(bar.root.querySelector<HTMLElement>('.tab-bar-more-menu')!.hidden).toBe(false)
  })

  it('does not take focus back after the person has left the bar', async () => {
    const bar = mount({ items, defaultValue: 'a' })
    bar.find('tab', 'c').focus()
    bar.find('tab', 'c').blur()
    await Promise.resolve()
    bar.update({ maxVisible: 2 })
    expect(document.activeElement).toBe(document.body)
  })
})
