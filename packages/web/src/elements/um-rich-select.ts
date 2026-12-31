import { RichSelectController } from '@umstack/core'
import type { InputVariant, Radius, RichSelectLabels, RichSelectOption, RichSelectOptions, Size, ValidationBehavior } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/rich-select'

export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'

function parseList<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

/**
 * Select with pictures, second lines, groups, search, and several choices (`<um-rich-select>`).
 * Like the other fields, it keeps its own choice: read or assign `selectedKeys`. Fires `um-selection-change` and `um-open-change`.
 */
export class UmRichSelect extends HTMLElement {
  static observedAttributes = [
    'options', 'default-selected-keys', 'selection-mode', 'searchable', 'clearable', 'max-shown', 'loading', 'name', 'label', 'placeholder',
    'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior', 'variant', 'size', 'radius', 'full-width',
    'locale', 'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private _options: readonly RichSelectOption[] = []
  private _labels: Partial<RichSelectLabels> | undefined
  private assigned: string[] | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: RichSelectController | undefined

  get options(): readonly RichSelectOption[] { return this._options }
  set options(value: readonly RichSelectOption[]) { this._options = Array.isArray(value) ? value : []; this.controller?.sync() }
  get labels(): Partial<RichSelectLabels> | undefined { return this._labels }
  set labels(value: Partial<RichSelectLabels> | undefined) { this._labels = value; this.controller?.sync() }
  /** Chosen values. Assigning them replaces the choice and fires no event. */
  get selectedKeys(): string[] { return this.controller?.selectedKeys ?? this.assigned ?? parseList<string>(this.getAttribute('default-selected-keys')) }
  set selectedKeys(value: Iterable<string>) {
    this.assigned = [...value]
    this.controller?.setSelectedKeys(this.assigned)
  }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['options', 'labels', 'selectedKeys'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete (this as Partial<UmRichSelect>)[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('div')
      this.root.className = 'catalog-picker rich-select'
      this.append(this.root)
      this.controller = new RichSelectController(this.root, () => this.readOptions())
      if (this.assigned) this.controller.setSelectedKeys(this.assigned)
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'options') this._options = parseList<RichSelectOption>(value)
    this.controller?.sync()
  }

  private readOptions(): RichSelectOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const flag = (name: string) => this.hasAttribute(name) && this.getAttribute(name) !== 'false'
    const behavior = text('validation-behavior')
    const maxShown = Number(text('max-shown'))
    return {
      options: this._options,
      selectionMode: text('selection-mode') === 'multiple' ? 'multiple' : 'single',
      defaultSelectedKeys: parseList<string>(this.getAttribute('default-selected-keys')),
      searchable: flag('searchable'),
      clearable: flag('clearable'),
      maxShown: maxShown > 0 ? maxShown : undefined,
      loading: flag('loading'),
      name: text('name'),
      label: text('label'),
      placeholder: text('placeholder'),
      description: text('description'),
      errorMessage: text('error-message'),
      required: flag('required'),
      disabled: flag('disabled'),
      readOnly: flag('readonly'),
      validationBehavior: behavior === 'aria' || behavior === 'native' ? behavior as ValidationBehavior : undefined,
      variant: text('variant') as InputVariant | undefined,
      size: text('size') as Size | undefined,
      radius: text('radius') as Radius | undefined,
      fullWidth: this.getAttribute('full-width') !== 'false',
      locale: text('locale'),
      'aria-label': text('aria-label'),
      'aria-labelledby': text('aria-labelledby'),
      'aria-describedby': text('aria-describedby'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onSelectionChange: keys => this.emit('um-selection-change', { keys }),
      onOpenChange: open => this.emit('um-open-change', { open }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
