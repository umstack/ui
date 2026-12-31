import '@umstack/core/css/transfer-list'
import { accessibilityAttributes, TransferListController, TransferListState } from '@umstack/core'
import type {
  TransferListActionView,
  TransferListItem,
  TransferListLabels,
  TransferListOptions,
  TransferListPanel,
  TransferListRow,
  TransferListSide,
  TransferListView,
  ValidationBehavior,
} from '@umstack/core'
import { readStringArrayAttribute } from './attributes.js'
import { placeChildren, setAttr, setData } from './dom.js'

export type { TransferListItem, TransferListLabels }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function setText(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text
}

/** Puts nodes in order without moving the ones that are already in place. */
function arrange(parent: HTMLElement, nodes: readonly HTMLElement[]) {
  let current = parent.firstElementChild
  let inPlace = 0
  while (current && current === nodes[inPlace]) {
    current = current.nextElementSibling
    inPlace++
  }
  if (!current && inPlace === nodes.length) return
  const keep = new Set<Element>(nodes)
  for (const child of [...parent.children]) if (!keep.has(child)) child.remove()
  placeChildren(parent, nodes)
}

/** Reads the JSON `items` attribute, dropping entries without a string `value`. */
function readItems(source: string | null): TransferListItem[] {
  if (!source) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed.flatMap((item: Partial<Record<keyof TransferListItem, unknown>> | null) =>
    typeof item === 'object' && item && typeof item.value === 'string'
      ? [{
          value: item.value,
          label: typeof item.label === 'string' ? item.label : item.value,
          description: typeof item.description === 'string' ? item.description : undefined,
          disabled: item.disabled === true,
        }]
      : [])
}

class ActionButtons {
  readonly root: HTMLDivElement
  private readonly nodes = new Map<string, HTMLButtonElement>()

  constructor(className: string) { this.root = element('div', className) }

  render(actions: readonly TransferListActionView[], locked: boolean) {
    this.root.hidden = !actions.length
    arrange(this.root, actions.map(({ action, label, inactive }) => {
      let button = this.nodes.get(action)
      if (!button) {
        button = element('button', 'transfer-list-button')
        button.type = 'button'
        button.dataset.transferAction = action
        this.nodes.set(action, button)
      }
      setAttr(button, 'aria-label', label)
      setAttr(button, 'title', label)
      setAttr(button, 'aria-disabled', inactive ? 'true' : null)
      button.disabled = locked
      return button
    }))
  }
}

interface DrawnRow { node: HTMLLIElement; row: TransferListRow }

function isSameRow(a: TransferListRow, b: TransferListRow) {
  return a.active === b.active && a.selected === b.selected && a.disabled === b.disabled
    && a.label === b.label && a.description === b.description && a.id === b.id
}

class Panel {
  readonly root = element('div', 'transfer-list-panel')
  private readonly title = element('span', 'transfer-list-title')
  private readonly count = element('span', 'transfer-list-count')
  private readonly search = element('input', 'transfer-list-search')
  private readonly selectAll = element('input', 'transfer-list-select-all-input')
  private readonly selectAllText = element('span', '')
  private readonly list = element('ul', 'transfer-list-items')
  private readonly message = element('p', 'transfer-list-empty')
  private readonly orders = new ActionButtons('transfer-list-orders')
  private rows = new Map<string, DrawnRow>()

  constructor(side: TransferListSide) {
    this.root.dataset.side = side
    const header = element('div', 'transfer-list-header')
    header.append(this.title, this.count)
    this.search.type = 'search'
    this.search.autocomplete = 'off'
    this.selectAll.type = 'checkbox'
    const selectAll = element('label', 'transfer-list-select-all')
    selectAll.append(this.selectAll, this.selectAllText)
    this.list.setAttribute('role', 'listbox')
    this.list.setAttribute('aria-multiselectable', 'true')
    this.root.append(header, this.search, selectAll, this.list, this.message, this.orders.root)
  }

  focus(options?: FocusOptions) { (this.list.hidden ? this.selectAll : this.list).focus(options) }
  checkValidity() { return this.selectAll.checkValidity() }
  reportValidity() { return this.selectAll.reportValidity() }

  render(panel: TransferListPanel, view: TransferListView, options: TransferListOptions) {
    const chosen = panel.side === 'chosen'
    this.title.id = panel.titleId
    setText(this.title, panel.title)
    this.count.id = panel.countId
    setText(this.count, panel.count)
    this.search.hidden = !view.searchable
    this.search.disabled = !!options.disabled
    setAttr(this.search, 'aria-label', panel.searchLabel)
    setAttr(this.search, 'placeholder', panel.searchText)
    this.selectAll.disabled = view.locked
    setAttr(this.selectAll, 'aria-label', panel.selectAllLabel)
    setText(this.selectAllText, panel.selectAllText)

    const { list } = this
    list.id = panel.listId
    list.hidden = !panel.rows.length
    setAttr(list, 'tabindex', String(panel.tabIndex))
    setAttr(list, 'aria-labelledby', panel.titleId)
    setAttr(list, 'aria-describedby', panel.describedBy)
    setAttr(list, 'aria-keyshortcuts', panel.keyShortcuts ?? null)
    setAttr(list, 'aria-disabled', options.disabled ? 'true' : null)
    setAttr(list, 'aria-readonly', options.readOnly ? 'true' : null)
    setAttr(list, 'aria-required', chosen && options.required ? 'true' : null)
    setAttr(list, 'aria-invalid', chosen && view.error ? 'true' : null)
    const previous = this.rows
    this.rows = new Map(panel.rows.map(row => [row.value, this.renderRow(row, previous.get(row.value))]))
    arrange(list, Array.from(this.rows.values(), drawn => drawn.node))
    setAttr(list, 'aria-activedescendant', panel.activeId ?? null)

    setText(this.message, panel.message)
    this.message.hidden = !panel.message
    this.orders.render(chosen ? view.orders : [], view.locked)
  }

  private renderRow(row: TransferListRow, existing?: DrawnRow): DrawnRow {
    if (existing && isSameRow(existing.row, row)) return existing
    const node = existing?.node ?? element('li', 'transfer-list-item')
    if (!existing) {
      const mark = element('span', 'transfer-list-mark')
      mark.setAttribute('aria-hidden', 'true')
      node.setAttribute('role', 'option')
      node.dataset.value = row.value
      node.append(mark, element('span', 'transfer-list-content'))
    }
    const content = node.lastElementChild as HTMLElement
    const text = row.description ? `${row.label} ${row.description}` : row.label
    if (content.textContent !== text || !!content.firstElementChild !== !!row.description) {
      content.textContent = row.description ? `${row.label} ` : row.label
      if (row.description) {
        const description = element('span', 'transfer-list-item-description')
        description.textContent = row.description
        content.append(description)
      }
    }
    if (node.id !== row.id) node.id = row.id
    setAttr(node, 'aria-selected', String(row.selected))
    setAttr(node, 'aria-disabled', row.disabled ? 'true' : null)
    setData(node, 'selected', row.selected ? 'true' : null)
    setData(node, 'disabled', row.disabled ? 'true' : null)
    setData(node, 'active', row.active ? 'true' : null)
    return { node, row }
  }
}

/** Form field that moves items between two lists. Emits `um-value-change` with `{ value }`. */
export class UmTransferList extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'items', 'value', 'default-value', 'reorderable', 'searchable', 'name', 'label', 'description',
    'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-transfer-list-${++UmTransferList._counter}`
  private _state: TransferListState | undefined
  private _controller: TransferListController | undefined
  private _initialValue: readonly string[] = []
  private _assignedValue: readonly string[] | undefined
  private _itemList: readonly TransferListItem[] | undefined
  private _labelOverrides: Partial<TransferListLabels> | undefined

  private readonly _root = element('div', 'transfer-list')
  private readonly _label = element('span', 'transfer-list-label')
  private readonly _help = element('p', 'transfer-list-description')
  private readonly _available = new Panel('available')
  private readonly _moves = new ActionButtons('transfer-list-moves')
  private readonly _chosen = new Panel('chosen')
  private readonly _error = element('p', 'transfer-list-error')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this._assignedValue ?? readStringArrayAttribute(this, 'value') ?? readStringArrayAttribute(this, 'default-value') ?? []
      this._state = new TransferListState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
      this._build()
    }
    this._controller?.dispose()
    this._controller = undefined
    this._render()
    this._controller = new TransferListController(this._root, this._state, {
      name: () => this.getAttribute('name') ?? undefined,
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._controller?.dispose()
    this._controller = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(readStringArrayAttribute(this, 'value') ?? [])
    this._render()
  }

  /** Chosen values in order. */
  get value(): string[] {
    return this._state?.value ?? [
      ...this._assignedValue ?? readStringArrayAttribute(this, 'value') ?? readStringArrayAttribute(this, 'default-value') ?? [],
    ]
  }
  set value(value: readonly string[]) {
    this._assignedValue = [...value]
    this._state?.setValue(value)
    this._render()
  }

  get items(): readonly TransferListItem[] { return this._itemList ?? readItems(this.getAttribute('items')) }
  set items(items: readonly TransferListItem[] | undefined) {
    this._itemList = items
    this._render()
  }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<TransferListLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<TransferListLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._available.checkValidity() }
  reportValidity() { return this._available.reportValidity() }
  override focus(options?: FocusOptions) { this._available.focus(options) }

  private _options(): TransferListOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      items: this.items,
      defaultValue: readStringArrayAttribute(this, 'default-value') ?? this._initialValue,
      reorderable: this.hasAttribute('reorderable'),
      searchable: this.getAttribute('searchable') !== 'false',
      labels: this._labelOverrides,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    const { _baseId: baseId, _root: root } = this
    root.setAttribute('role', 'group')
    this._label.id = `${baseId}-label`
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    const layout = element('div', 'transfer-list-layout')
    layout.append(this._available.root, this._moves.root, this._chosen.root)
    const values = element('span', 'transfer-list-values')
    values.hidden = true
    root.append(this._label, this._help, layout, values, this._error)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root } = this
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(root, 'aria-describedby', view.describedBy ?? null)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    for (const [node, text = ''] of [[this._label, options.label], [this._help, options.description]] as const) {
      setText(node, text)
      node.hidden = !text
    }
    setText(this._error, view.error)
    this._available.render(view.available, view, options)
    this._moves.render(view.moves, view.locked)
    this._chosen.render(view.chosen, view, options)
    this._controller?.update()
  }
}
