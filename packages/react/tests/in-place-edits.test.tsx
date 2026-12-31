import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, expect, it, vi } from 'vitest'
import { CommandPalette } from '../src/command-palette.js'
import { Kanban } from '../src/kanban.js'
import { TreeView } from '../src/tree-view.js'

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  // jsdom keeps the dialog's open state but has no modal top layer.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
})

interface Item { value: string; label: string; description: string }
const views: [name: string, render: (items: Item[]) => ReactNode, content: string][] = [
  ['tree', items => <TreeView items={items} />, '.tree-view-content'],
  ['kanban', cards => <Kanban columns={[{ value: 'a', label: 'A', cards }]} />, '.kanban-content'],
  ['command palette', items => <CommandPalette items={items} defaultOpen />, '.command-palette-content'],
]

it.each(views)('shows an item that was changed in place when the parent of a %s renders', async (_, render, content) => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const item = { value: 'a', label: 'Old', description: ' old' }
  const items = [item]
  const show = async (next: Item[]) => {
    await act(async () => { root.render(render(next)) })
    return container.querySelector(content)!.textContent
  }
  expect(await show(items)).toBe('Old old')
  item.description = ' new'
  expect(await show([...items])).toBe('Old new')
  item.description = ' newest'
  expect(await show(items)).toBe('Old newest')
  await act(async () => { root.unmount() })
  container.remove()
})
