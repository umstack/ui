import type { TreeItem, TreeRow } from '@umstack/core'
import { patchAttributes, placeChild, setAttr } from './dom.js'

export type TreeItemRenderer = (item: TreeItem, row: TreeRow) => Node | string

export function isTreeItem(value: unknown): value is TreeItem {
  const item = value as TreeItem | null
  return typeof item?.value === 'string' && typeof item.label === 'string'
    && (item.children === undefined || Array.isArray(item.children) && item.children.every(isTreeItem))
}

export function parseTreeItems(raw: string | null): TreeItem[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(value) ? value.filter(isTreeItem) : []
  } catch { return [] }
}

/** Keeps the row elements of a tree in step with `TreeState.rows`, reusing them so that the focused one keeps focus. */
export class TreeRowElements {
  /** `shown` is the row the node was last completely written from. */
  private rows = new Map<string, { node: HTMLDivElement; signature: string; item: TreeItem; shown?: TreeRow }>()

  constructor(private readonly tree: HTMLElement) {}

  clear() {
    this.rows.clear()
    this.tree.replaceChildren()
  }

  private createContent(row: TreeRow, renderItem: TreeItemRenderer | undefined): Node[] {
    const toggle = document.createElement('span')
    toggle.className = 'tree-view-toggle'
    const content = document.createElement('span')
    content.className = 'tree-view-content'
    if (row.kind === 'item' && renderItem) content.append(renderItem(row.item, row))
    else {
      content.textContent = row.text
      if (row.kind === 'item' && row.item.description) {
        const description = document.createElement('span')
        description.className = 'tree-view-description'
        description.textContent = row.item.description
        content.append(description)
      }
    }
    return [toggle, content]
  }

  patch(rows: readonly TreeRow[], renderItem?: TreeItemRenderer) {
    // Remove first: the rows that stay are then never moved, so the focused one keeps focus.
    const keys = new Set(rows.map(row => row.key))
    for (const [key, { node }] of this.rows) if (!keys.has(key)) { node.remove(); this.rows.delete(key) }
    let previous: Element | undefined
    rows.forEach((row, index) => {
      const signature = JSON.stringify([row.text, row.item.description, row.expandable, renderItem ? [row.level, row.selected, row.expanded, row.disabled] : 0])
      let entry = this.rows.get(row.key)
      if (!entry) {
        const node = document.createElement('div')
        node.className = 'tree-view-item'
        entry = { node, signature: '', item: row.item }
        this.rows.set(row.key, entry)
      }
      const { node } = entry
      const redrawn = entry.signature !== signature || renderItem && entry.item !== row.item
      if (redrawn) {
        node.replaceChildren(...this.createContent(row, renderItem))
        entry.signature = signature
        entry.item = row.item
      }
      // Read only now, because the renderer may have updated this tree itself.
      const { shown } = entry
      patchAttributes(node, row.attributes, shown?.attributes)
      // New content comes with a new arrow.
      patchAttributes(node.firstElementChild!, row.toggleAttributes, redrawn ? undefined : shown?.toggleAttributes)
      if (row.kind !== 'loading' && shown?.tabIndex !== row.tabIndex) setAttr(node, 'tabindex', String(row.tabIndex))
      if (shown?.level !== row.level) node.style.setProperty('--tree-view-level', String(row.level))
      entry.shown = row
      placeChild(this.tree, node, index, previous)
      previous = node
    })
  }
}
