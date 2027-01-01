import { CollectionController } from '@umstack/core'
import type { CollectionOptions } from '@umstack/core'
import { readStringArrayAttribute } from './attributes.js'

function moveContent(host: HTMLElement, container: HTMLElement, prefix: Node[] = []) {
  if (container.parentNode !== host) {
    container.replaceChildren(...prefix, ...host.childNodes)
    host.replaceChildren(container)
  } else {
    let node = host.firstChild
    while (node) {
      const next = node.nextSibling
      if (node !== container) container.appendChild(node)
      node = next
    }
  }
}

function watchContent(host: HTMLElement, container: HTMLElement, prefix: Node[] = []) {
  const observer = new MutationObserver(() => moveContent(host, container, prefix))
  observer.observe(host, { childList: true })
  return observer
}

const wrappers = new WeakMap<Element, HTMLElement>()

export abstract class CollectionElement extends HTMLElement {
  protected abstract readonly kind: 'listbox' | 'menu'
  static observedAttributes = ['selection-mode', 'selected-keys', 'default-selected-keys', 'disabled-keys',
    'disabled', 'disallow-empty-selection', 'orientation', 'loop', 'close-on-select', 'label', 'aria-label', 'aria-labelledby']
  private _wrapper: HTMLDivElement | undefined
  private _controller: CollectionController | undefined
  private _observer: MutationObserver | undefined
  private _lifecycle: AbortController | undefined
  private _selectedKeys: string[] | undefined
  private _disabledKeys: string[] | undefined
  private _mounting = false

  get selectedKeys(): string[] { return this._controller?.state.selectedKeys ?? [...(this._selectedKeys ?? readStringArrayAttribute(this, 'selected-keys') ?? this.defaultSelectedKeys)] }
  set selectedKeys(keys: Iterable<string>) { this._selectedKeys = [...keys]; this.syncCollection() }
  get defaultSelectedKeys(): string[] { return readStringArrayAttribute(this, 'default-selected-keys') ?? [] }
  set defaultSelectedKeys(keys: Iterable<string>) { this.setAttribute('default-selected-keys', JSON.stringify([...keys])) }
  get disabledKeys(): string[] { return [...(this._disabledKeys ?? readStringArrayAttribute(this, 'disabled-keys') ?? [])] }
  set disabledKeys(keys: Iterable<string>) { this._disabledKeys = [...keys]; this.syncCollection() }

  connectedCallback() {
    this._mounting = true
    try {
      if (!this._wrapper) {
        this._wrapper = document.createElement('div')
        wrappers.set(this, this._wrapper)
        this._wrapper.className = this.kind
        this._wrapper.setAttribute('role', this.kind)
        this._wrapper.dataset.collection = this.kind
        const children = [...this.childNodes]
        // Append the wrapper before moving children so child custom elements
        // stay connected inside this host and avoid detached observer creation.
        this.appendChild(this._wrapper)
        for (const child of children) this._wrapper.appendChild(child)
        this._controller = new CollectionController(this._wrapper, this.kind)
        this._selectedKeys ??= readStringArrayAttribute(this, 'selected-keys')
      }
      this._lifecycle?.abort()
      this._lifecycle = new AbortController()
      const { signal } = this._lifecycle
      this._wrapper.addEventListener('click', event => this._controller!.click(event), { signal })
      this._wrapper.addEventListener('keydown', event => this._controller!.keydown(event), { signal })
      this._wrapper.addEventListener('focusin', event => this._controller!.focusIn(event), { signal })
      this._wrapper.addEventListener('focusout', event => this._controller!.focusOut(event), { signal })
      this._observer?.disconnect()
      this._observer = new MutationObserver(records => {
        // Adopting reconnects items and is recorded too. One update at the end covers all of it.
        this._mounting = true
        try {
          for (let pending = records; pending.length; pending = this._observer?.takeRecords() ?? []) this._adopt(pending)
        } finally {
          this._mounting = false
        }
        this.syncCollection()
      })
      this._observer.observe(this, { subtree: true, childList: true, characterData: true })
    } finally {
      this._mounting = false
    }
    this.syncCollection()
  }

  disconnectedCallback() { this._observer?.disconnect(); this._lifecycle?.abort() }
  attributeChangedCallback(name: string) {
    if (name === 'selected-keys') this._selectedKeys = readStringArrayAttribute(this, 'selected-keys') ?? []
    this.syncCollection()
  }
  override focus(options?: FocusOptions) { this._controller?.focus(undefined, options) }

  private _adopt(records: readonly MutationRecord[]) {
    let adoptRoot = false
    for (const { type, target } of records) {
      if (type !== 'childList') continue
      if (target === this) adoptRoot = true
      else if (target instanceof CollectionItemElement || target instanceof CollectionSectionElement) target.adoptContent()
    }
    if (adoptRoot) moveContent(this, this._wrapper!)
  }

  /** @internal Called by descendant items when mounting or updating attributes. */
  notifyItemChange() {
    if (!this._mounting) this.syncCollection()
  }

  /** @internal Refresh descendant metadata without rebuilding content. */
  syncCollection() {
    if (!this._wrapper || !this._controller) return
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label')
    if (label) {
      if (this._wrapper.getAttribute('aria-label') !== label) this._wrapper.setAttribute('aria-label', label)
    } else if (this._wrapper.hasAttribute('aria-label')) {
      this._wrapper.removeAttribute('aria-label')
    }
    const labelledby = this.getAttribute('aria-labelledby')
    if (labelledby) {
      if (this._wrapper.getAttribute('aria-labelledby') !== labelledby) this._wrapper.setAttribute('aria-labelledby', labelledby)
    } else if (this._wrapper.hasAttribute('aria-labelledby')) {
      this._wrapper.removeAttribute('aria-labelledby')
    }
    this._controller.update({
      selectionMode: (this.getAttribute('selection-mode') ?? 'none') as CollectionOptions['selectionMode'],
      selectedKeys: this._selectedKeys,
      defaultSelectedKeys: readStringArrayAttribute(this, 'default-selected-keys'),
      disabledKeys: this.disabledKeys,
      disabled: this.hasAttribute('disabled'),
      disallowEmptySelection: this.hasAttribute('disallow-empty-selection'),
      orientation: (this.getAttribute('orientation') ?? 'vertical') as CollectionOptions['orientation'],
      loop: this.getAttribute('loop') !== 'false',
      closeOnSelect: this.getAttribute('close-on-select') !== 'false',
      onSelectionChange: selectedKeys => {
        if (this._selectedKeys !== undefined) { this._selectedKeys = selectedKeys; this.syncCollection() }
        this.dispatchEvent(new CustomEvent('um-selection-change', { detail: { selectedKeys }, bubbles: true, composed: true }))
      },
      onAction: key => this.dispatchEvent(new CustomEvent('um-action', { detail: { key }, bubbles: true, composed: true })),
      onClose: reason => this.dispatchEvent(new CustomEvent('um-close', { detail: { reason }, bubbles: true, composed: true })),
    })
  }
}

let nextItem = 0

export abstract class CollectionItemElement extends HTMLElement {
  protected abstract readonly kind: 'listbox' | 'menu'
  static observedAttributes = ['id', 'value', 'text-value', 'selected', 'active', 'disabled', 'danger']
  private _item: HTMLDivElement | undefined
  private _key = `um-item-${++nextItem}`
  private _observer: MutationObserver | undefined

  connectedCallback() {
    if (!this.isConnected) return
    if (!this._item) {
      this._item = document.createElement('div')
      this._item.className = `${this.kind}-item`
      this._item.setAttribute('data-collection-item', '')
      while (this.firstChild) this._item.appendChild(this.firstChild)
      this.appendChild(this._item)
    }
    this._patch()
    this._observer?.disconnect()
    this._observer = undefined
    // When owned by a CollectionElement, its single subtree observer delegates child adoption.
    if (!this.closest('um-listbox, um-menu')) {
      this._observer = watchContent(this, this._item)
    }
  }
  disconnectedCallback() { this._observer?.disconnect(); this._observer = undefined }
  attributeChangedCallback() { this._patch() }

  /** @internal Adopt nodes appended directly to the host element. */
  adoptContent() {
    if (this._item) moveContent(this, this._item)
  }

  private _patch() {
    if (!this._item) return
    const item = this._item
    const role = this.kind === 'listbox' ? 'option' : 'menuitem'
    if (item.getAttribute('role') !== role) item.setAttribute('role', role)
    const key = this.getAttribute('value') ?? (this.id || this._key)
    if (item.dataset.key !== key) item.dataset.key = key
    const text = this.getAttribute('text-value')
    if (text !== null) {
      if (item.dataset.textValue !== text) item.dataset.textValue = text
    } else if (item.hasAttribute('data-text-value')) {
      item.removeAttribute('data-text-value')
    }
    const selected = this.hasAttribute('selected')
    const disabled = this.hasAttribute('disabled')
    const selectedStr = String(selected)
    if (item.dataset.selectedProp !== selectedStr) item.dataset.selectedProp = selectedStr
    item.toggleAttribute('data-item-disabled', disabled)
    for (const attr of ['selected', 'active', 'disabled', 'danger']) {
      if (this.hasAttribute(attr)) {
        if (item.getAttribute(`data-${attr}`) !== 'true') item.setAttribute(`data-${attr}`, 'true')
      } else if (item.hasAttribute(`data-${attr}`)) {
        item.removeAttribute(`data-${attr}`)
      }
    }
    const tabIndex = disabled ? '-1' : '0'
    if (item.getAttribute('tabindex') !== tabIndex) item.setAttribute('tabindex', tabIndex)
    if (disabled) {
      if (item.getAttribute('aria-disabled') !== 'true') item.setAttribute('aria-disabled', 'true')
    } else if (item.hasAttribute('aria-disabled')) {
      item.removeAttribute('aria-disabled')
    }
    if (this.kind === 'listbox' && item.getAttribute('aria-selected') !== selectedStr) {
      item.setAttribute('aria-selected', selectedStr)
    }
    const owner = this.closest<CollectionElement>('um-listbox, um-menu')
    // An item outside the wrapper takes part once the owner's observer has moved it inside.
    if (owner && wrappers.get(owner)?.contains(this) !== false) owner.notifyItemChange?.()
  }
}

export abstract class CollectionSectionElement extends HTMLElement {
  protected abstract readonly kind: 'listbox' | 'menu'
  static observedAttributes = ['title', 'aria-label']
  private _section: HTMLDivElement | undefined
  private _title: HTMLDivElement | undefined
  private _observer: MutationObserver | undefined

  connectedCallback() {
    if (!this.isConnected) return
    if (!this._section) {
      this._section = document.createElement('div')
      this._section.className = `${this.kind}-section`
      this._section.setAttribute('role', 'group')
      this._title = document.createElement('div')
      this._title.className = `${this.kind}-section-title`
      this._section.appendChild(this._title)
      while (this.firstChild) this._section.appendChild(this.firstChild)
      this.appendChild(this._section)
    }
    this._patch()
    this._observer?.disconnect()
    this._observer = undefined
    if (!this.closest('um-listbox, um-menu')) {
      this._observer = watchContent(this, this._section, [this._title!])
    }
  }
  disconnectedCallback() { this._observer?.disconnect(); this._observer = undefined }
  attributeChangedCallback() { this._patch() }

  /** @internal Adopt nodes appended directly to the host element. */
  adoptContent() {
    if (this._section && this._title) moveContent(this, this._section, [this._title])
  }

  private _patch() {
    if (!this._section || !this._title) return
    const title = this.getAttribute('title') ?? ''
    if (this._title.textContent !== title) this._title.textContent = title
    this._title.hidden = !title
    const label = this.getAttribute('aria-label') ?? this.getAttribute('title')
    if (label) {
      if (this._section.getAttribute('aria-label') !== label) this._section.setAttribute('aria-label', label)
    } else if (this._section.hasAttribute('aria-label')) {
      this._section.removeAttribute('aria-label')
    }
  }
}
