import '../register.js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CollectionController, createToastQueue } from '@umstack/core'
import type { CommandItem, KanbanCard, TransferListItem, TreeItem } from '@umstack/core'
import type { UmCommandPalette } from '../elements/um-command-palette.js'
import type { UmKanban } from '../elements/um-kanban.js'
import { UmKeyValue } from '../elements/um-key-value.js'
import type { UmLocale } from '../elements/um-locale.js'
import { UmStepper, UmStepperItem } from '../elements/um-stepper.js'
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

  it('shows the steps in a new language, although nothing else about them changed', async () => {
    document.body.innerHTML = '<um-locale lang="en"><um-stepper><um-stepper-item value="a" title="Order"></um-stepper-item></um-stepper></um-locale>'
    await settle()
    const button = document.querySelector('.stepper-trigger')!
    expect(button.getAttribute('aria-label')).toBe('Step 1: Order')
    document.querySelector<UmLocale>('um-locale')!.messages = { 'stepper.step': 'Крок {step}', 'stepper.stepWithTitle': 'Крок {step}: {title}' }
    await settle()
    expect(button.getAttribute('aria-label')).toBe('Крок 1: Order')
    expect(texts('.stepper-caption')).toEqual(['Крок 1'])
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

  it('shows a kanban card edited while the board is out of the document', () => {
    const card: KanbanCard = { value: 'x', label: 'Old' }
    const board = mount<UmKanban>('um-kanban', { columns: [{ value: 'a', label: 'A', cards: [card] }] }, { label: 'B' })
    board.remove()
    board.readOnly = true
    card.label = 'New'
    document.body.append(board)
    expect(texts('.kanban-content')).toEqual(['New'])
  })

  it('draws a command again when a field was replaced by one without a value', () => {
    const items: CommandItem[] = [
      { value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B', description: 'Old desc' },
      { value: 'c', label: 'C', shortcut: 'mod+s' }, { value: 'd', label: 'D', icon: 'M0 0h24' },
    ]
    const palette = mount<UmCommandPalette>('um-command-palette', { items, open: true }, { label: 'P' })
    palette.items = items.map(({ value, label }, index) => ({ value, label, ...index % 2 ? { disabled: undefined } : { description: undefined } }))
    expect(palette.querySelectorAll('[data-disabled], .command-palette-description, .command-palette-shortcut, .command-palette-icon')).toHaveLength(0)
  })

  it('draws a custom command icon again when the keywords it reads change, and keeps rows for new handlers', () => {
    const command: CommandItem = { value: 'x', label: 'X', keywords: ['one'] }
    const palette = mount<UmCommandPalette>('um-command-palette', { items: [command], open: true }, { label: 'P' })
    palette.renderIcon = item => item.keywords?.join()
    ;(command.keywords as string[]).push('two')
    palette.items = [command]
    expect(texts('.command-palette-icon')).toEqual(['one,two'])
    const withHandler = () => [{ ...command, run: () => {} }]
    palette.items = withHandler()
    const row = palette.querySelector('[role="option"]')
    palette.items = withHandler()
    expect(palette.querySelector('[role="option"]')).toBe(row)
  })

  it('shows a toast that was edited in the queue', () => {
    const queue = createToastQueue<UmToastContent>({ defaultDuration: 0 })
    mount<UmToaster>('um-toaster', { queue })
    queue.add({ title: 'Old' })
    Object.assign(queue.getSnapshot().visible[0]!, { title: 'New' })
    queue.add({ title: 'Other' })
    expect(texts('.toast-title').sort()).toEqual(['New', 'Other'])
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

describe('callbacks that throw or change the data', () => {
  it('draws a tree row again after its renderer failed once', () => {
    let fails = true
    const tree = mount<UmTreeView>('um-tree-view', {}, { label: 'T' })
    tree.renderItem = item => { if (fails && item.label === 'Bad') throw new Error('render'); return item.label }
    expect(() => { tree.items = [{ value: 'a', label: 'Good' }, { value: 'b', label: 'Bad' }] }).toThrow('render')
    fails = false
    tree.focus()
    tree.expandedKeys = []
    const [, second] = tree.querySelectorAll<HTMLElement>('.tree-view-item')
    expect([second!.getAttribute('role'), second!.dataset.treeKey, second!.tabIndex, second!.textContent]).toEqual(['treeitem', 'item:b', -1, 'Bad'])

    fails = true
    expect(() => { tree.items = [{ value: 'a', label: 'Bad' }, { value: 'b', label: 'Bad' }] }).toThrow('render')
    fails = false
    tree.expandedKeys = []
    expect(texts('.tree-view-content')).toEqual(['Bad', 'Bad'])
  })

  it('places a row whose renderer takes away the row before it, or puts it elsewhere', () => {
    const [a, b, c]: TreeItem[] = labels(3).map(label => ({ value: label, label }))
    const tree = mount<UmTreeView>('um-tree-view', { items: [a!, b!] }, { label: 'T' })
    let once = () => {}
    tree.renderItem = item => { if (item.description) { const run = once; once = () => {}; run() } return item.label }
    const shown = () => texts('um-tree-view .tree-view-content')
    const edited = { ...b!, description: 'New' }
    once = () => { tree.items = [edited, c!] }
    tree.items = [a!, edited]
    expect(shown()).toEqual(['Item 1', 'Item 2'])

    tree.items = [a!, b!]
    const other = document.createElement('div')
    other.append(document.createElement('p'))
    once = () => { other.prepend(tree.querySelector('.tree-view-item')!) }
    tree.items = [a!, { ...edited }]
    expect(shown()).toEqual(['Item 1'])
    tree.items = [a!, b!]
    expect(shown()).toEqual(['Item 0', 'Item 1'])
  })

  it('places a new row whose renderer takes the other rows away', () => {
    const start = [{ value: 'a', label: 'a' }, { value: 'b', label: 'b' }]
    const next = [{ value: 'new', label: 'new' }, ...start]
    const once = (run: () => void) => { let ran = false; return (label: string) => { if (label === 'new' && !ran) { ran = true; run() } return label } }

    const tree = mount<UmTreeView>('um-tree-view', { items: start }, { label: 'T' })
    const drawRow = once(() => { tree.items = next.slice(0, 1) })
    tree.renderItem = item => drawRow(item.label)
    tree.items = next
    expect(texts('.tree-view-content')[0]).toBe('new')

    const board = mount<UmKanban>('um-kanban', { columns: [{ value: 'c', label: 'C', cards: start }] }, { label: 'B' })
    const drawCard = once(() => { board.columns = [{ value: 'c', label: 'C', cards: next.slice(0, 1) }] })
    board.renderCard = card => drawCard(card.label)
    board.columns = [{ value: 'c', label: 'C', cards: next }]
    expect(texts('.kanban-content')[0]).toBe('new')
  })
})

it('reads a step again after it was taken out and put back', async () => {
  document.body.innerHTML = `<um-stepper active-step="a">${['a', 'b', 'c'].map(name => `<um-stepper-item value="${name}" title="${name}"></um-stepper-item>`).join('')}</um-stepper>`
  await settle()
  const stepper = document.querySelector('um-stepper')!
  const [first, second] = stepper.querySelectorAll('um-stepper-item')
  const button = first!.querySelector('button')!
  first!.remove()
  stepper.setAttribute('active-step', 'b')
  second!.before(first!)
  expect([button.getAttribute('aria-current'), button.tabIndex]).toEqual([null, -1])
  first!.remove()
  stepper.setAttribute('disabled', '')
  second!.before(first!)
  expect(button.disabled).toBe(true)
})

it('leaves the other steps alone when one is appended, but not when one is written while the active one is out', async () => {
  const step = (name: string) => Object.assign(document.createElement('um-stepper-item'), { value: name, title: name })
  const stepper = mount('um-stepper', {})
  stepper.append(step('a'), step('b'))
  await settle()
  const [first, second] = stepper.querySelectorAll('um-stepper-item')
  const nodes = touched(stepper, () => { stepper.append(step('c')); (stepper as UmStepper).refresh() })
  expect([first, second].filter(item => [...nodes].some(node => item!.contains(node)))).toEqual([])
  first!.remove()
  second!.setAttribute('title', 'b')
  second!.before(first!)
  expect(second!.querySelector('button')!.getAttribute('aria-current')).toBe('step')
})

it('updates one toast without writing to the others', () => {
  const queue = createToastQueue<UmToastContent>({ maxVisible: Infinity, defaultDuration: 0 })
  const toaster = mount<UmToaster>('um-toaster', { queue })
  const [first] = labels(5).map(title => queue.add({ title, description: 'Text', color: 'success', variant: 'flat', closeable: true }))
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
