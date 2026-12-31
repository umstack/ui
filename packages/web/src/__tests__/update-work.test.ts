import '../register.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CollectionController, createToastQueue } from '@umstack/core'
import type { CommandItem, KanbanCard, TransferListItem, TreeItem } from '@umstack/core'
import type { UmCommandPalette } from '../elements/um-command-palette.js'
import type { UmKanban } from '../elements/um-kanban.js'
import { UmKeyValue } from '../elements/um-key-value.js'
import { UmStepperItem } from '../elements/um-stepper.js'
import { UmTimeline } from '../elements/um-timeline.js'
import type { UmToastContent, UmToaster } from '../elements/um-toast.js'
import type { UmTransferList } from '../elements/um-transfer-list.js'
import type { UmTreeView } from '../elements/um-tree-view.js'

const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve() }
const press = (key: string, target = document.activeElement!) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
const texts = (selector: string) => Array.from(document.querySelectorAll(selector), node => node.textContent)
const labels = (count: number) => Array.from({ length: count }, (_, index) => `Item ${index}`)

function mount<T extends HTMLElement>(tag: string, properties: Partial<T>, attributes: Record<string, string> = {}): T {
  const element = document.createElement(tag) as T
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  Object.assign(element, properties)
  document.body.append(element)
  return element
}

/** The nodes that `change` wrote to, moved, or filled. */
function touched(root: Node, change: () => void): Set<Node> {
  const observer = new MutationObserver(() => {})
  observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
  change()
  const nodes = new Set(observer.takeRecords().map(({ target }) => target))
  observer.disconnect()
  return nodes
}

beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

describe('lists of item elements', () => {
  it.each([
    ['um-timeline', 10, () => vi.spyOn(UmTimeline.prototype, 'refresh')],
    ['um-key-value', 10, () => vi.spyOn(UmKeyValue.prototype, 'refresh')],
    ['um-stepper', 60, () => vi.spyOn(UmStepperItem.prototype, 'syncState')],
  ] as const)('%s does not go over all items again for each item that mounts', async (tag, limit, watch) => {
    const work = watch()
    const root = document.createElement(tag)
    for (const label of labels(30)) {
      const item = document.createElement(`${tag}-item`)
      for (const name of ['title', 'label', 'value']) item.setAttribute(name, label)
      root.append(item)
    }
    document.body.append(root)
    await settle()
    expect(root.textContent).toContain('Item 29')
    expect(work.mock.calls.length).toBeLessThanOrEqual(limit)
  })

  it.each([['um-timeline', '.timeline-item'], ['um-key-value', '.key-value-item']])('%s follows items that move, leave, and come back', async (tag, entries) => {
    document.body.innerHTML = `<${tag}>${['a', 'b', 'c'].map(name => `<${tag}-item title="${name}" label="${name}"></${tag}-item>`).join('')}</${tag}>`
    await settle()
    const [first, second, third] = document.querySelectorAll(`${tag}-item`)
    const order = () => texts(entries).map(text => text?.trim())
    third!.after(first!)
    await settle()
    expect(order()).toEqual(['b', 'c', 'a'])
    second!.remove()
    await settle()
    expect(order()).toEqual(['c', 'a'])
    third!.before(second!)
    await settle()
    expect(order()).toEqual(['b', 'c', 'a'])
  })

  it('reads a listbox once after items are added', async () => {
    document.body.innerHTML = '<um-listbox aria-label="L"><um-listbox-item value="a">A</um-listbox-item></um-listbox>'
    await settle()
    const update = vi.spyOn(CollectionController.prototype, 'update')
    const items = labels(20).map(label => Object.assign(document.createElement('um-listbox-item'), { textContent: label }))
    document.querySelector('um-listbox')!.append(...items)
    await settle()
    expect(document.querySelectorAll('.listbox > um-listbox-item [role="option"]')).toHaveLength(21)
    expect(update.mock.calls.length).toBeLessThan(4)
  })
})

describe('arrow keys', () => {
  it('touch only the two rows of a tree that trade the tab stop', () => {
    const items: TreeItem[] = labels(20).map(label => ({ value: label, label }))
    const tree = mount<UmTreeView>('um-tree-view', { items }, { label: 'T' })
    const rows = tree.querySelectorAll<HTMLElement>('[role="treeitem"]')
    rows[0]!.focus()
    const nodes = [...touched(tree, () => press('ArrowDown'))].filter(node => node instanceof Element && node.closest('[role="treeitem"]'))
    expect(nodes).toEqual([rows[0], rows[1]])
    expect(document.activeElement).toBe(rows[1])
  })

  it('touch only two rows of a command palette, and put back a row that something removed', () => {
    const items: CommandItem[] = labels(20).map(label => ({ value: label, label }))
    const palette = mount<UmCommandPalette>('um-command-palette', { items, open: true }, { label: 'P' })
    const input = palette.querySelector('input')!
    const rows = palette.querySelectorAll('[role="option"]')
    const nodes = [...touched(palette, () => press('ArrowDown', input))].filter(node => node instanceof Element && node.closest('[role="option"]'))
    expect(nodes).toEqual([rows[0], rows[1]])
    rows[5]!.remove()
    press('ArrowDown', input)
    expect(texts('.command-palette-label')).toEqual(labels(20))
  })

  it('touch only two rows of a transfer list', () => {
    const items: TransferListItem[] = labels(20).map(label => ({ value: label, label }))
    const field = mount<UmTransferList>('um-transfer-list', { items })
    const list = field.querySelector<HTMLElement>('[data-side="available"] [role="listbox"]')!
    list.focus()
    const nodes = touched(list, () => press('ArrowDown'))
    expect(nodes).toEqual(new Set([list, list.children[0], list.children[1]]))
  })
})

describe('data edited in place', () => {
  it('shows a tree label and description once the tab stop moves', () => {
    const items: TreeItem[] = labels(4).map(label => ({ value: label, label }))
    const tree = mount<UmTreeView>('um-tree-view', { items }, { label: 'T' })
    tree.querySelector<HTMLElement>('[role="treeitem"]')!.focus()
    items[3]!.label = 'Renamed'
    press('ArrowDown')
    expect(texts('.tree-view-content')[3]).toBe('Renamed')
    items[2]!.description = 'Added'
    press('ArrowDown')
    expect(texts('.tree-view-description')).toEqual(['Added'])
  })

  it('shows a kanban card, a command, and a transfer item once the same objects are assigned again', () => {
    const card: KanbanCard = { value: 'x', label: 'Old' }
    const columns = [{ value: 'a', label: 'A', cards: [card] }]
    const board = mount<UmKanban>('um-kanban', { columns }, { label: 'B' })
    card.label = 'New card'
    board.columns = columns
    expect(texts('.kanban-content')).toEqual(['New card'])

    const command: CommandItem = { value: 'x', label: 'Old', keywords: ['one'], shortcut: 'mod+k' }
    const palette = mount<UmCommandPalette>('um-command-palette', { items: [command], open: true }, { label: 'P' })
    Object.assign(command, { label: 'New command', shortcut: 'shift+p' })
    palette.items = [command]
    expect(texts('.command-palette-label')).toEqual(['New command'])
    expect(palette.querySelector('[role="option"]')!.getAttribute('aria-keyshortcuts')).toBe('Shift+P')

    const item: TransferListItem = { value: 'x', label: 'Old' }
    const field = mount<UmTransferList>('um-transfer-list', { items: [item] })
    Object.assign(item, { label: 'New item', description: 'More' })
    field.items = [item]
    expect(texts('.transfer-list-content')).toEqual(['New item More'])
  })
})

it('updates one toast without writing to the others', () => {
  const queue = createToastQueue<UmToastContent>({ maxVisible: Infinity, defaultDuration: 0 })
  const toaster = mount<UmToaster>('um-toaster', { queue })
  const [first] = labels(5).map(title => queue.add({ title }))
  const toasts = [...toaster.querySelectorAll('.toast')]
  const target = toasts.find(toast => toast.textContent?.includes('Item 0'))!
  const others = toasts.filter(toast => toast !== target)
  const nodes = touched(toaster, () => { queue.update(first!, { title: 'Changed' }) })
  expect(target.textContent).toContain('Changed')
  expect([...nodes].filter(node => others.some(other => other.contains(node)))).toEqual([])
})

it('writes nothing to tabs and accordions that are already up to date, and leaves nested ones alone', async () => {
  document.body.innerHTML = `<um-tabs id="outer"><um-tab-list><um-tab tab-id="a">A</um-tab><um-tab tab-id="b">B</um-tab></um-tab-list>
    <um-tab-panel tab-id="a"><um-tabs><um-tab-list><um-tab tab-id="b">Inner</um-tab></um-tab-list><um-tab-panel tab-id="b">In</um-tab-panel></um-tabs></um-tab-panel>
    <um-tab-panel tab-id="b">Second</um-tab-panel></um-tabs>
    <um-accordion><um-accordion-item title="One" item-key="1">1</um-accordion-item><um-accordion-item title="Two" item-key="2">2</um-accordion-item></um-accordion>`
  await settle()
  const [first, second, inner] = document.querySelectorAll<HTMLElement>('.tab')
  second!.click()
  await settle()
  expect([first, second, inner].map(tab => tab!.getAttribute('aria-selected'))).toEqual(['false', 'true', 'true'])
  first!.click()
  await settle()
  expect([first, second, inner].map(tab => tab!.getAttribute('aria-selected'))).toEqual(['true', 'false', 'true'])
  first!.focus()
  expect([...touched(document.querySelector('#outer')!, () => first!.dispatchEvent(new FocusEvent('focusin', { bubbles: true })))]
    .filter(node => node instanceof Element && node.matches('.tab, .tab-panel'))).toEqual([])
  const [, other] = document.querySelectorAll('.accordion-item')
  const nodes = touched(other!, () => { document.querySelector<HTMLElement>('.accordion-trigger')!.click() })
  expect(nodes.size).toBe(0)
})
