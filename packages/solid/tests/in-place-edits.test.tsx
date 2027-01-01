import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { beforeEach, expect, it } from 'vitest'
import { CommandPalette } from '../src/command-palette.js'
import { Kanban } from '../src/kanban.js'
import { TreeView } from '../src/tree-view.js'

beforeEach(() => {
  // jsdom keeps the dialog's open state but has no modal top layer.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})

interface Item { value: string; label: string; description: string }
const views: [name: string, view: (items: () => Item[]) => JSX.Element, content: string][] = [
  ['tree', items => <TreeView items={items()} />, '.tree-view-content'],
  ['kanban', items => <Kanban columns={[{ value: 'a', label: 'A', cards: items() }]} />, '.kanban-content'],
  ['command palette', items => <CommandPalette items={items()} defaultOpen />, '.command-palette-content'],
]

it.each(views)('shows a plain item that was changed in place once the list of a %s is new', (_, view, content) => {
  const container = document.createElement('div')
  document.body.append(container)
  const item = { value: 'a', label: 'Old', description: ' old' }
  const [items, setItems] = createSignal<Item[]>([item])
  const destroy = render(() => view(items), container)
  flush()
  expect(container.querySelector(content)!.textContent).toBe('Old old')
  item.description = ' new'
  setItems([item])
  flush()
  expect(container.querySelector(content)!.textContent).toBe('Old new')
  destroy()
  container.remove()
})
