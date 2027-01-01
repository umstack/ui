import { flushSync, mount, unmount } from 'svelte'
import { beforeEach, expect, it } from 'vitest'
import CommandPaletteHarness from './CommandPaletteHarness.svelte'
import KanbanHarness from './KanbanHarness.svelte'
import TreeViewHarness from './TreeViewHarness.svelte'

beforeEach(() => {
  // jsdom keeps the dialog's open state but has no modal top layer.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})

interface Item { value: string; label: string; description: string }
interface View { update: (items: Item[]) => void; destroy: () => Promise<void> }
const views: [name: string, start: (target: HTMLElement, items: Item[]) => View, content: string][] = [
  ['tree', (target, items) => {
    const app = mount(TreeViewHarness, { target, props: { initial: { items } } })
    return { update: next => app.update({ items: next }), destroy: () => unmount(app) }
  }, '.tree-view-content'],
  ['kanban', (target, items) => {
    const columns = (cards: Item[]) => [{ value: 'a', label: 'A', cards }]
    const app = mount(KanbanHarness, { target, props: { initial: { columns: columns(items) } } })
    return { update: next => app.update({ columns: columns(next) }), destroy: () => unmount(app) }
  }, '.kanban-content'],
  ['command palette', (target, items) => {
    const app = mount(CommandPaletteHarness, { target, props: { initial: { items, open: true } } })
    return { update: next => app.update({ items: next, open: true }), destroy: () => unmount(app) }
  }, '.command-palette-content'],
]

it.each(views)('shows a plain item that was changed in place once the list of a %s is new', async (_, start, content) => {
  const container = document.createElement('div')
  document.body.append(container)
  const item = { value: 'a', label: 'Old', description: 'old' }
  const view = start(container, [item])
  flushSync()
  expect(container.querySelector(content)!.textContent).toContain('old')
  item.description = 'new'
  view.update([item])
  flushSync()
  expect(container.querySelector(content)!.textContent).toContain('new')
  await view.destroy()
  container.remove()
})
