import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
import { KanbanController, KanbanState } from '@umstack/core'
import type { KanbanCard, KanbanCardView, KanbanColumn, KanbanColumnView, KanbanLabels, KanbanMoveEvent, KanbanOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanColumn, KanbanLabels, KanbanMoveEvent }
export type KanbanCardRenderer = (card: KanbanCard, view: KanbanCardView) => Node | string

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isCard = (value: unknown): value is KanbanCard => isRecord(value) && typeof value.value === 'string' && typeof value.label === 'string'

function parseColumns(raw: string | null): KanbanColumn[] {
  let value: unknown
  try { value = JSON.parse(raw ?? '[]') } catch { return [] }
  if (!Array.isArray(value)) return []
  return value.flatMap((column: unknown): KanbanColumn[] => {
    if (!isCard(column)) return []
    const { cards, limit } = column as { cards?: unknown; limit?: unknown }
    return [{
      value: column.value, label: column.label,
      cards: Array.isArray(cards) ? cards.filter(isCard) : [],
      limit: typeof limit === 'number' ? limit : undefined,
    }]
  })
}

interface CardEntry { node: HTMLLIElement; handle: HTMLButtonElement; content: HTMLDivElement; menuButton: HTMLButtonElement; signature?: string; card?: KanbanCard }
interface ColumnEntry { node: HTMLDivElement; title: HTMLDivElement; count: HTMLSpanElement; countLabel: HTMLSpanElement; list: HTMLUListElement; empty: HTMLParagraphElement; cards: Map<string, CardEntry> }

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  return node
}
function control(className: string) {
  const node = create('button', className)
  node.type = 'button'
  return node
}
function setAttribute(node: HTMLElement, name: string, value: string | null | undefined) {
  if (value === null || value === undefined) node.removeAttribute(name)
  else if (node.getAttribute(name) !== value) node.setAttribute(name, value)
}
function setAttributes(node: HTMLElement, attributes: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(attributes)) setAttribute(node, name, value)
}
function setText(node: HTMLElement, text: string) { if (node.textContent !== text) node.textContent = text }

/** Reuse nodes by key. Removing first means that the nodes that stay, and their focus, are not moved. */
function patchList<Entry extends { node: HTMLElement }, Row extends { key: string }>(
  parent: HTMLElement, entries: Map<string, Entry>, rows: readonly Row[], build: () => Entry, patch: (entry: Entry, row: Row) => void,
) {
  const keys = new Set(rows.map(row => row.key))
  for (const [key, { node }] of entries) if (!keys.has(key)) { node.remove(); entries.delete(key) }
  rows.forEach((row, index) => {
    let entry = entries.get(row.key)
    if (!entry) entries.set(row.key, entry = build())
    patch(entry, row)
    if (parent.children[index] !== entry.node) parent.insertBefore(entry.node, parent.children[index] ?? null)
  })
}

export class UmKanban extends HTMLElement {
  static observedAttributes = ['columns', 'read-only', 'heading-level', 'label', 'aria-label', 'aria-labelledby', 'aria-describedby']
  private _state: KanbanState | undefined
  private _controller: KanbanController | undefined
  private _lifecycle: AbortController | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLDivElement | undefined
  private _columnsNode = create('div', 'kanban-columns')
  private _menu = create('div', 'kanban-menu dropdown')
  private _columns: readonly KanbanColumn[] = []
  private _labels: Partial<KanbanLabels> | undefined
  private _renderCard: KanbanCardRenderer | undefined
  private _entries = new Map<string, ColumnEntry>()

  /** Assign new columns in the `um-move` handler to accept the move. */
  get columns() { return [...this._columns] }
  set columns(value: readonly KanbanColumn[]) { this._columns = [...value]; this.sync() }
  get labels(): Partial<KanbanLabels> | undefined { return this._labels }
  set labels(value: Partial<KanbanLabels> | undefined) { this._labels = value; this.sync() }
  get renderCard() { return this._renderCard }
  set renderCard(value: KanbanCardRenderer | undefined) {
    this._renderCard = value
    for (const { cards } of this._entries.values()) for (const entry of cards.values()) entry.signature = undefined
    this.patch()
  }
  get readOnly() { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', value) }
  override focus(options?: FocusOptions) { this._controller?.focus(options) }

  connectedCallback() {
    if (!this._state) {
      this._state = new KanbanState(this.options())
      this._root = create('div', 'kanban')
      this._root.setAttribute('role', 'group')
      this._menu.setAttribute('role', 'menu')
      this._menu.setAttribute('popover', 'auto')
      this._root.append(this._columnsNode)
      this.replaceChildren(this._root)
      this._controller = new KanbanController(this._state, this._root, () => this.patch())
    }
    this._lifecycle?.abort()
    this._lifecycle = new AbortController()
    this._controller!.connect(this._lifecycle.signal)
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this.sync())
    this.sync()
  }
  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._lifecycle?.abort()
  }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'columns') this._columns = parseColumns(value)
    this.sync()
  }

  private options(): KanbanOptions {
    return {
      columns: this._columns,
      labels: this._labels,
      i18n: getElementI18n(this),
      readOnly: this.readOnly,
      headingLevel: Number(this.getAttribute('heading-level')) || undefined,
      onMove: move => { this.dispatchEvent(new CustomEvent<KanbanMoveEvent>('um-move', { detail: move, bubbles: true, composed: true })) },
    }
  }

  private sync() {
    if (!this._state) return
    this._state.sync(this.options())
    this.patch()
  }

  private buildColumn(): ColumnEntry {
    const node = create('div', 'kanban-column')
    const header = create('div', 'kanban-header')
    const title = create('div', 'kanban-title')
    const count = create('span', 'kanban-count')
    count.setAttribute('aria-hidden', 'true')
    const countLabel = create('span', 'kanban-hidden')
    const list = create('ul', 'kanban-list')
    const empty = create('p', 'kanban-empty')
    header.append(title, count, countLabel)
    node.append(header, list, empty)
    return { node, title, count, countLabel, list, empty, cards: new Map() }
  }

  private patchColumn(entry: ColumnEntry, view: KanbanColumnView) {
    setAttributes(entry.node, view.attributes)
    setAttributes(entry.title, view.titleAttributes)
    setText(entry.title, view.column.label)
    setText(entry.count, view.countText)
    setText(entry.countLabel, view.countLabel)
    setAttributes(entry.list, view.listAttributes)
    entry.empty.hidden = view.cards.length > 0
    setText(entry.empty, this._state!.labels.empty)
    patchList(entry.list, entry.cards, view.cards, () => this.buildCard(), (card, row) => this.patchCard(card, row))
  }

  private buildCard(): CardEntry {
    return {
      node: create('li', 'kanban-card'),
      handle: control('kanban-control kanban-handle'),
      content: create('div', 'kanban-content'),
      menuButton: control('kanban-control'),
    }
  }

  private patchCard(entry: CardEntry, view: KanbanCardView) {
    const { node, handle, content, menuButton } = entry
    const { card } = view
    setAttributes(node, view.attributes)
    setAttributes(handle, view.handleAttributes)
    setAttributes(menuButton, view.menuButtonAttributes)
    for (const button of [handle, menuButton]) setAttribute(button, 'tabindex', String(view.tabIndex))
    if (this.readOnly) { handle.remove(); menuButton.remove() }
    if (!content.parentNode) node.append(content)
    if (!this.readOnly && !handle.parentNode) { node.prepend(handle); node.append(menuButton) }
    const signature = JSON.stringify([card.label, card.description, this._renderCard && view.pending])
    if (entry.signature === signature && (!this._renderCard || entry.card === card)) return
    entry.signature = signature
    entry.card = card
    if (this._renderCard) { content.replaceChildren(this._renderCard(card, view)); return }
    content.textContent = card.label
    if (!card.description) return
    const description = create('span', 'kanban-description')
    description.textContent = card.description
    content.append(description)
  }

  private patch() {
    if (!this._state || !this._root) return
    const { columns, menu } = this._state
    setAttribute(this._root, 'aria-label', this.getAttribute('aria-label') ?? this.getAttribute('label'))
    for (const name of ['aria-labelledby', 'aria-describedby']) setAttribute(this._root, name, this.getAttribute(name))
    setAttribute(this._root, 'data-read-only', this.readOnly ? 'true' : undefined)
    setAttribute(this._columnsNode, 'tabindex', this.readOnly ? '0' : undefined)
    patchList(this._columnsNode, this._entries, columns, () => this.buildColumn(), (entry, view) => this.patchColumn(entry, view))
    if (this.readOnly) this._menu.remove()
    else if (!this._menu.parentNode) this._columnsNode.after(this._menu)
    setAttribute(this._menu, 'aria-label', menu.label)
    const i18n = getElementI18n(this)
    if (i18n.hasProvider) this._menu.dir = i18n.direction
    else this._menu.removeAttribute('dir')
    const nodes = new Map([...this._menu.children].map(node => [(node as HTMLElement).dataset.kanbanItem, node as HTMLButtonElement]))
    const items = menu.items.map(item => {
      const node = nodes.get(item.key) ?? control('dropdown-item')
      node.tabIndex = -1
      setAttributes(node, item.attributes)
      const hint = create('span', 'kanban-menu-hint')
      hint.textContent = item.hint ?? ''
      node.replaceChildren(item.label, ...item.hint ? [hint] : [])
      return node
    })
    // Replacing the same nodes would take focus out of the menu.
    if (items.length !== this._menu.children.length || items.some((node, index) => node !== this._menu.children[index])) this._menu.replaceChildren(...items)
    this._controller!.paint()
  }
}
