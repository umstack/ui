import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import { CommandPaletteController, CommandPaletteState } from '@umstack/core'
import type { CommandItem, CommandPaletteEntry, CommandPaletteOptions } from '@umstack/core'
import { createXIcon } from '../icons.js'
import { setAttr } from './dom.js'

export type CommandIconRenderer = (item: CommandItem) => Node | string | undefined

let nextId = 0

function parseItems(value: string | null): CommandItem[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((item): item is CommandItem => item && typeof item.value === 'string' && typeof item.label === 'string')
      : []
  } catch { return [] }
}

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

function createIcon(...paths: string[]) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  for (const [name, value] of Object.entries({
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })) svg.setAttribute(name, value)
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    svg.append(path)
  }
  return svg
}

function setOptional(node: Element, name: string, value: string | undefined) {
  if (value === undefined) node.removeAttribute(name)
  else node.setAttribute(name, value)
}

interface CommandRow {
  node: HTMLElement
  /** What the item said when it was drawn, because the owner may change it in place. */
  drawn: ReadonlyMap<string, unknown>
  active: boolean | undefined
}

/** A value as it counts for the row: functions show nothing, and the inside of an object may change in place. */
function shownValue(value: unknown): unknown {
  if (typeof value === 'function') return undefined
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : value
}

/** Whether the row still shows the item. A field without a value counts as missing. */
function isDrawn({ drawn }: CommandRow, item: CommandItem): boolean {
  let count = 0
  for (const [name, field] of Object.entries(item)) {
    const value = shownValue(field)
    if (value === undefined) continue
    if (drawn.get(name) !== value) return false
    count++
  }
  return count === drawn.size
}

export class UmCommandPalette extends HTMLElement {
  static observedAttributes = ['open', 'items', 'hotkey', 'default-query', 'filter', 'locale', 'loading', 'keep-open', 'label', 'aria-label', 'placeholder', 'empty-content', 'loading-content', 'close-label', 'disable-animation']

  private paletteId = `um-command-palette-${++nextId}`
  private state = new CommandPaletteState(this.paletteId)
  private controller: CommandPaletteController | undefined
  private events: AbortController | undefined
  private itemData: readonly CommandItem[] = []
  private customFilter: CommandPaletteOptions['filter']
  private resultsFormatter: CommandPaletteOptions['formatResults']
  private iconRenderer: CommandIconRenderer | undefined
  private rows = new Map<string, CommandRow>()
  private groups: { section: string; nodes: HTMLElement[] }[] = []
  private spinner!: HTMLElement
  private closeButton!: HTMLButtonElement
  private empty!: HTMLElement
  private status!: HTMLElement

  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  showModal() { this.open = true }
  close() { this.open = false }
  get items() { return [...this.itemData] }
  set items(value: readonly CommandItem[]) { this.itemData = [...value]; this.patch() }
  get filter() { return this.customFilter }
  set filter(value: CommandPaletteOptions['filter']) { this.customFilter = value; this.patch() }
  get formatResults() { return this.resultsFormatter }
  set formatResults(value: CommandPaletteOptions['formatResults']) { this.resultsFormatter = value; this.patch() }
  get renderIcon() { return this.iconRenderer }
  set renderIcon(value: CommandIconRenderer | undefined) { this.iconRenderer = value; this.rows.clear(); this.patch() }

  connectedCallback() {
    if (!this.controller) this.build()
    this.events?.abort()
    this.events = new AbortController()
    this.controller!.connect(this.events.signal)
    this.patch()
  }
  disconnectedCallback() { this.events?.abort() }
  connectedMoveCallback() {
    // A state-preserving move must leave the native dialog and its opener in place.
  }
  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'items') this.itemData = parseItems(value)
    this.patch()
  }

  private options(): CommandPaletteOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      items: this.itemData,
      open: this.open,
      hotkey: text('hotkey'),
      defaultQuery: text('default-query'),
      filter: this.customFilter ?? (text('filter') === 'false' ? false : undefined),
      locale: text('locale'),
      loading: this.hasAttribute('loading'),
      closeOnSelect: !this.hasAttribute('keep-open'),
      label: text('aria-label') ?? text('label'),
      placeholder: text('placeholder'),
      emptyContent: text('empty-content'),
      loadingContent: text('loading-content'),
      closeLabel: text('close-label'),
      formatResults: this.resultsFormatter,
      onOpenChange: open => { if (this.emit('um-open-change', { open }, true)) this.open = open },
      onQueryChange: query => { this.emit('um-query-change', { query }) },
      onAction: (value, item) => { this.emit('um-action', { value, item }) },
    }
  }
  private emit(name: string, detail: object, cancelable = false) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }))
  }

  private build() {
    const dialog = create('dialog', 'modal command-palette')
    Object.assign(dialog.dataset, { size: 'xl', radius: 'lg', placement: 'top', shadow: 'lg', backdrop: 'opaque', scrollBehavior: 'inside' })
    const header = create('div', 'command-palette-header')
    const searchIcon = createIcon('M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z', 'm16 16 5 5')
    searchIcon.classList.add('command-palette-search-icon')
    const input = create('input', 'command-palette-input')
    input.type = 'text'
    input.autocomplete = 'off'
    input.spellcheck = false
    for (const [name, value] of Object.entries({
      autocapitalize: 'off', enterkeyhint: 'go', role: 'combobox', 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox',
    })) input.setAttribute(name, value)
    this.spinner = create('span', 'spinner')
    this.spinner.dataset.size = 'sm'
    this.spinner.setAttribute('aria-hidden', 'true')
    this.closeButton = create('button', 'command-palette-close')
    this.closeButton.type = 'button'
    this.closeButton.setAttribute('data-dialog-close', '')
    this.closeButton.append(createXIcon())
    header.append(searchIcon, input, this.spinner, this.closeButton)
    const list = create('div', 'command-palette-list')
    list.setAttribute('role', 'listbox')
    this.empty = create('div', 'command-palette-empty')
    this.empty.setAttribute('aria-hidden', 'true')
    this.status = create('span', 'command-palette-status')
    this.status.setAttribute('role', 'status')
    dialog.append(header, list, this.empty, this.status)
    this.append(dialog)
    this.controller = new CommandPaletteController(this.state, { dialog, input, list }, () => this.patch())
  }

  private patch() {
    if (!this.controller || !this.isConnected) return
    const options = this.options()
    const view = this.state.view(options)
    const { dialog, input, list } = this.controller.elements
    dialog.toggleAttribute('data-disable-animation', this.hasAttribute('disable-animation'))
    input.placeholder = view.placeholder
    input.setAttribute('aria-label', view.label)
    input.setAttribute('aria-controls', view.listId)
    input.setAttribute('aria-expanded', String(view.total > 0))
    this.spinner.hidden = !view.loading
    this.closeButton.setAttribute('aria-label', view.closeLabel)
    list.id = view.listId
    list.hidden = !view.total
    list.setAttribute('aria-label', view.label)
    list.setAttribute('aria-busy', String(view.loading))
    this.empty.hidden = view.total > 0
    this.empty.textContent = view.status
    const status = view.open ? view.status : ''
    if (this.status.textContent !== status) this.status.textContent = status

    // Reuse the nodes of unchanged commands, so moving the highlight does not rebuild the list.
    const previous = this.rows
    this.rows = new Map()
    const groups = view.groups.map(({ section, entries }) => {
      const nodes = entries.map(entry => {
        const existing = previous.get(entry.id)
        const row: CommandRow = existing && isDrawn(existing, entry.item) ? existing : {
          node: this.createRow(entry),
          drawn: new Map(Object.entries(entry.item).map(([name, value]) => [name, shownValue(value)] as const).filter(([, value]) => value !== undefined)),
          active: undefined,
        }
        if (row.active !== entry.active) {
          row.active = entry.active
          row.node.setAttribute('aria-selected', String(entry.active))
          setAttr(row.node, 'data-active', entry.active ? 'true' : null)
        }
        this.rows.set(entry.id, row)
        return row.node
      })
      return { section, nodes }
    })
    const shown = this.groups
    this.groups = groups
    const unchanged = shown.length === groups.length && groups.every(({ section, nodes }, index) => {
      const group = shown[index]!
      return group.section === section && group.nodes.length === nodes.length && nodes.every((node, position) =>
        node === group.nodes[position] && node.parentElement?.parentElement === list)
    })
    if (!unchanged) {
      list.replaceChildren(...groups.map(({ section, nodes }) => {
        const group = create('div', 'command-palette-group')
        if (section) {
          group.setAttribute('role', 'group')
          group.setAttribute('aria-label', section)
          const heading = create('div', 'command-palette-heading')
          heading.setAttribute('aria-hidden', 'true')
          heading.textContent = section
          group.append(heading)
        }
        group.append(...nodes)
        return group
      }))
    }
    setOptional(input, 'aria-activedescendant', view.active?.id)
    this.controller.commit(options)
  }

  private createRow(entry: CommandPaletteEntry) {
    const { item } = entry
    const node = create('div', 'command-palette-item')
    node.id = entry.id
    node.setAttribute('role', 'option')
    setOptional(node, 'aria-describedby', entry.descriptionId)
    setOptional(node, 'aria-keyshortcuts', entry.ariaKeyShortcuts)
    node.setAttribute('aria-disabled', String(entry.disabled))
    if (entry.disabled) node.dataset.disabled = 'true'
    const icon = this.iconRenderer?.(item) ?? (item.icon ? createIcon(item.icon) : undefined)
    if (icon) {
      const slot = create('span', 'command-palette-icon')
      slot.setAttribute('aria-hidden', 'true')
      slot.append(icon)
      node.append(slot)
    }
    const content = create('span', 'command-palette-content')
    const label = create('span', 'command-palette-label')
    label.textContent = item.label
    content.append(label)
    if (entry.descriptionId) {
      const description = create('span', 'command-palette-description')
      description.id = entry.descriptionId
      description.setAttribute('aria-hidden', 'true')
      description.textContent = item.description!
      content.append(description)
    }
    node.append(content)
    if (entry.shortcutKeys.length) {
      const shortcut = create('span', 'command-palette-shortcut')
      shortcut.setAttribute('aria-hidden', 'true')
      shortcut.append(...entry.shortcutKeys.map(key => {
        const kbd = create('kbd', 'kbd')
        kbd.dataset.size = 'sm'
        kbd.textContent = key
        return kbd
      }))
      node.append(shortcut)
    }
    return node
  }
}
