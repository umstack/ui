import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import { accessibilityAttributes, TreeSelectController, TreeSelectState } from '@umstack/core'
import type { SelectionMode, TreeItem, TreeSelectLabels, TreeSelectOptions, ValidationBehavior } from '@umstack/core'
import { parseStringArray } from './attributes.js'
import { setAttr, setData } from './dom.js'
import { parseTreeItems, TreeRowElements } from './tree-rows.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { TreeSelectLabels }

function element<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string, attributes: Record<string, string> = {}) {
  const node = document.createElement(name)
  node.className = className
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value)
  return node
}

/** Form field that opens a tree. Emits `um-selection-change` with `{ selectedKeys }`. */
export class UmTreeSelect extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'items', 'selection-mode', 'independent-selection', 'selected-keys', 'disabled-keys', 'searchable',
    'clearable', 'name', 'placeholder', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'variant', 'size',
    'radius', 'full-width', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-tree-select-${++UmTreeSelect._counter}`
  private _state: TreeSelectState | undefined
  private _controller: TreeSelectController | undefined
  private _lifecycle: AbortController | undefined
  private _stopI18n: (() => void) | undefined
  private _items: readonly TreeItem[] = []
  private _initialKeys: string[] = []
  private _loadChildren: TreeSelectOptions['loadChildren']
  private _labelOverrides: Partial<TreeSelectLabels> | undefined
  private _valueLabels: Readonly<Record<string, string>> | undefined

  private readonly _root = element('div', 'tree-select')
  private readonly _label = element('label', 'tree-select-label')
  private readonly _field = element('div', 'tree-select-field')
  private readonly _trigger = element('button', 'tree-select-trigger', { type: 'button', role: 'combobox', 'aria-haspopup': 'dialog' })
  private readonly _value = element('span', 'tree-select-value')
  private readonly _clear = element('button', 'tree-select-clear', { type: 'button' })
  private readonly _native = element('select', 'tree-select-native', { tabindex: '-1', 'aria-hidden': 'true' })
  private readonly _popup = element('div', 'tree-select-popover', { popover: 'auto', role: 'dialog', tabindex: '-1' })
  private readonly _search = element('input', 'tree-select-search', { type: 'search', autocomplete: 'off', enterkeyhint: 'search' })
  private readonly _tree = element('div', 'tree-view-items', { role: 'tree' })
  private readonly _empty = element('div', 'tree-view-empty')
  private readonly _status = element('span', 'tree-view-announcement', { role: 'status' })
  private readonly _searchStatus = element('span', 'tree-view-announcement', { role: 'status' })
  private readonly _help = element('p', 'tree-select-description')
  private readonly _error = element('p', 'tree-select-error', { 'aria-live': 'polite' })
  private readonly _rows = new TreeRowElements(this._tree)

  connectedCallback() {
    if (!this._state) {
      this._initialKeys = parseStringArray(this.getAttribute('selected-keys') ?? this.getAttribute('default-selected-keys'))
      this._state = new TreeSelectState(this._baseId, {
        ...this._options(),
        defaultExpandedKeys: parseStringArray(this.getAttribute('default-expanded-keys')),
      })
      this._controller = new TreeSelectController(this._root, this._state, {
        onSelectionChange: selectedKeys => {
          this.dispatchEvent(new CustomEvent('um-selection-change', { detail: { selectedKeys }, bubbles: true, composed: true }))
        },
        render: () => this._render(),
      })
      this._build()
    }
    this._lifecycle?.abort()
    this._lifecycle = new AbortController()
    this._controller!.connect(this._lifecycle.signal)
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._sync())
    this._sync()
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._lifecycle?.abort()
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return
    if (name === 'items') this._items = parseTreeItems(next)
    if (name === 'selected-keys') this._state?.setSelectedKeys(parseStringArray(next))
    this._sync()
  }

  get items(): readonly TreeItem[] { return this._items }
  set items(items: readonly TreeItem[]) {
    this._items = [...items]
    this._sync()
  }

  /** Selected values. With several choices, a fully ticked parent stands for everything inside it. */
  get selectedKeys(): string[] {
    return this._state?.selectedKeys ?? parseStringArray(this.getAttribute('selected-keys') ?? this.getAttribute('default-selected-keys'))
  }
  set selectedKeys(keys: Iterable<string>) {
    if (!this._state) {
      this.setAttribute('selected-keys', JSON.stringify([...keys]))
      return
    }
    this._state.setSelectedKeys(keys)
    this._render()
  }

  get disabledKeys(): string[] { return parseStringArray(this.getAttribute('disabled-keys')) }
  set disabledKeys(keys: Iterable<string>) { this.setAttribute('disabled-keys', JSON.stringify([...keys])) }

  get loadChildren() { return this._loadChildren }
  set loadChildren(loadChildren: TreeSelectOptions['loadChildren']) {
    this._loadChildren = loadChildren
    this._sync()
  }

  /** Names for selected values whose branch is not loaded yet. */
  get valueLabels(): Readonly<Record<string, string>> { return this._valueLabels ?? {} }
  set valueLabels(labels: Readonly<Record<string, string>> | undefined) {
    this._valueLabels = labels
    this._sync()
  }

  /** Translated strings for the parts the component names itself. */
  get labels(): Partial<TreeSelectLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<TreeSelectLabels> | undefined) {
    this._labelOverrides = labels
    this._sync()
  }

  checkValidity() { return this._native.checkValidity() }
  reportValidity() { return this._native.reportValidity() }
  override focus(options?: FocusOptions) { this._trigger.focus(options) }

  private _options(): TreeSelectOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      items: this._items,
      selectionMode: text('selection-mode') as SelectionMode | undefined,
      independentSelection: this.hasAttribute('independent-selection'),
      defaultSelectedKeys: this._initialKeys,
      valueLabels: this._valueLabels,
      disabledKeys: this.disabledKeys,
      loadChildren: this._loadChildren,
      searchable: this.hasAttribute('searchable'),
      clearable: this.hasAttribute('clearable'),
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      placeholder: text('placeholder'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    this._label.id = `${this._baseId}-label`
    this._label.htmlFor = this._trigger.id = `${this._baseId}-trigger`
    this._popup.id = `${this._baseId}-popover`
    this._trigger.setAttribute('aria-controls', this._popup.id)
    this._help.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._clear.textContent = '×'
    this._trigger.append(this._value)
    this._field.append(this._trigger, this._native)
    const view = element('div', 'tree-view')
    view.append(this._tree, this._empty, this._status, this._searchStatus)
    this._popup.append(view)
    this._root.append(this._label, this._field, this._popup, this._help, this._error)
    this.replaceChildren(this._root)
  }

  private _sync() {
    if (!this._state) return
    this._state.sync(this._options())
    this._render()
  }

  private _render() {
    if (!this._state) return
    const { view } = this._state
    const flag = (name: string) => this.hasAttribute(name) ? 'true' : null
    const { _root: root, _trigger: trigger, _native: native, _popup: popup, _search: search, _tree: tree } = this
    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'size', this.getAttribute('size') || 'md')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'fullWidth', flag('full-width'))
    setData(root, 'disabled', flag('disabled'))
    setData(root, 'required', flag('required'))
    setData(root, 'invalid', view.error ? 'true' : null)
    this._fill(this._label, this.getAttribute('label') ?? '')

    for (const node of [trigger, popup, tree]) {
      setAttr(node, 'aria-label', view.ariaLabel ?? null)
      setAttr(node, 'aria-labelledby', view.ariaLabelledby ?? null)
    }
    const i18n = getElementI18n(this)
    if (i18n.hasProvider) popup.dir = i18n.direction
    else popup.removeAttribute('dir')
    setAttr(trigger, 'aria-expanded', String(view.open))
    setAttr(trigger, 'aria-describedby', view.describedBy ?? null)
    setAttr(trigger, 'aria-required', flag('required'))
    setAttr(trigger, 'aria-readonly', flag('readonly'))
    setAttr(trigger, 'aria-invalid', view.error ? 'true' : null)
    setAttr(trigger, 'popovertarget', view.locked ? null : popup.id)
    trigger.disabled = native.disabled = this.hasAttribute('disabled')
    setData(this._value, 'empty', view.empty ? 'true' : null)
    this._write(this._value, view.text)
    setAttr(this._clear, 'aria-label', view.labels.clear)
    if (!view.showClear) this._clear.remove()
    else if (!this._clear.isConnected) trigger.after(this._clear)
    setAttr(native, 'name', this.getAttribute('name'))
    native.required = view.required

    setAttr(search, 'aria-label', view.labels.search)
    setAttr(search, 'placeholder', view.labels.search)
    if (!this.hasAttribute('searchable')) search.remove()
    else if (search.parentElement !== popup) popup.prepend(search)
    setAttr(tree, 'aria-multiselectable', view.multiple ? 'true' : null)
    tree.hidden = !view.rows.length
    this._empty.hidden = !view.open || view.rows.length > 0
    this._write(this._empty, view.emptyText)
    this._write(this._status, view.announcement)
    this._write(this._searchStatus, view.searchStatus)
    this._rows.patch(view.rows)

    this._fill(this._help, this.getAttribute('description') ?? '')
    this._fill(this._error, view.error)
    this._controller!.paint()
  }

  /** Rewriting identical text could make a screen reader repeat it. */
  private _write(node: HTMLElement, text: string) { if (node.textContent !== text) node.textContent = text }
  private _fill(node: HTMLElement, text: string) {
    this._write(node, text)
    node.hidden = !text
  }
}
