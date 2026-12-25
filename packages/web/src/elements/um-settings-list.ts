import '@umstack/core/css/settings-list'
import {
  SettingsListController,
  type SettingsListItem,
  type SettingsListOptions,
  type Size,
} from '@umstack/core'

export class UmSettingsList extends HTMLElement {
  static observedAttributes = [
    'items', 'values', 'default-values', 'title', 'description', 'aria-label',
    'divided', 'variant', 'size', 'disabled', 'read-only', 'disable-animation',
  ]

  private _items: readonly SettingsListItem[] | undefined
  private _values: Readonly<Record<string, boolean>> | undefined
  private _defaultValues: Readonly<Record<string, boolean>> | undefined
  private _onItemChange: SettingsListOptions['onItemChange']
  private _onValuesChange: SettingsListOptions['onValuesChange']
  private root: HTMLElement | undefined
  private controller: SettingsListController | undefined

  get items(): readonly SettingsListItem[] { return this._items ?? this.parseJsonAttr<SettingsListItem[]>('items') ?? [] }
  set items(next: readonly SettingsListItem[]) { this._items = next; this.controller?.sync() }

  get values(): Readonly<Record<string, boolean>> | undefined { return this._values }
  set values(next: Readonly<Record<string, boolean>> | undefined) { this._values = next; this.controller?.sync() }

  get defaultValues(): Readonly<Record<string, boolean>> | undefined { return this._defaultValues }
  set defaultValues(next: Readonly<Record<string, boolean>> | undefined) { this._defaultValues = next; this.controller?.sync() }

  get onItemChange(): SettingsListOptions['onItemChange'] { return this._onItemChange }
  set onItemChange(fn: SettingsListOptions['onItemChange']) { this._onItemChange = fn }

  get onValuesChange(): SettingsListOptions['onValuesChange'] { return this._onValuesChange }
  set onValuesChange(fn: SettingsListOptions['onValuesChange']) { this._onValuesChange = fn }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('section')
      this.root.className = 'settings-list'
      this.append(this.root)
    }
    this.controller ??= new SettingsListController(this.root, () => this.readOptions())
    this.controller.connect()
  }

  disconnectedCallback() {
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.controller?.sync()
  }

  private parseJsonAttr<T>(name: string): T | undefined {
    const raw = this.getAttribute(name)
    if (!raw) return undefined
    try { return JSON.parse(raw) as T } catch { return undefined }
  }

  private readOptions(): SettingsListOptions {
    return {
      items: this.items,
      values: this._values ?? this.parseJsonAttr<Record<string, boolean>>('values'),
      defaultValues: this._defaultValues ?? this.parseJsonAttr<Record<string, boolean>>('default-values'),
      title: this.getAttribute('title') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      ariaLabel: this.getAttribute('aria-label') ?? undefined,
      divided: this.getAttribute('divided') !== 'false',
      variant: this.getAttribute('variant') === 'plain' ? 'plain' : 'card',
      size: (this.getAttribute('size') as Size | null) ?? undefined,
      disabled: this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false',
      readOnly: this.hasAttribute('read-only') && this.getAttribute('read-only') !== 'false',
      disableAnimation: this.hasAttribute('disable-animation') && this.getAttribute('disable-animation') !== 'false',
      onItemChange: (id, checked, values) => {
        this._onItemChange?.(id, checked, values)
        this.dispatchEvent(new CustomEvent('um-item-change', { detail: { id, checked, values }, bubbles: true, composed: true }))
      },
      onValuesChange: values => {
        this._onValuesChange?.(values)
        this.dispatchEvent(new CustomEvent('um-values-change', { detail: { values }, bubbles: true, composed: true }))
      },
    }
  }
}
