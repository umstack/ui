import { CatalogPickerState, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type { CatalogPickerConfig, CatalogPickerEntry, CatalogPickerLabels, CatalogPickerOptions, ValidationBehavior } from '@umstack/core'
import { createElement } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

function chevron(): SVGSVGElement {
  const namespace = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(namespace, 'svg')
  for (const [name, value] of Object.entries({
    class: 'catalog-picker-chevron', 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })) svg.setAttribute(name, value)
  const path = document.createElementNS(namespace, 'path')
  path.setAttribute('d', 'm6 9 6 6 6-6')
  svg.append(path)
  return svg
}

let uid = 0

function parseList(raw: string | null): string[] | undefined {
  if (!raw?.trim()) return undefined
  const trimmed = raw.trim()
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {
      // Fall through to whitespace/comma split.
    }
  }
  return trimmed.split(/[\s,]+/).filter(Boolean)
}

/**
 * Shared light-DOM base for searchable domain pickers (`um-country-picker`, `um-language-picker`,
 * `um-time-zone-picker`, `um-currency-picker`). Subclasses import their own stylesheet and config.
 */
export abstract class UmCatalogPickerBase<TOptions extends CatalogPickerOptions> extends HTMLElement {
  protected static readonly baseAttributes = [
    'value', 'default-value', 'locale', 'preferred', 'clearable', 'required', 'disabled', 'readonly',
    'name', 'label', 'placeholder', 'description', 'error-message', 'validation-behavior',
    'variant', 'size', 'radius', 'full-width', 'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  protected readonly pickerId: string
  protected state: CatalogPickerState<TOptions> | undefined
  protected root: HTMLDivElement | undefined
  private disconnectBinding: (() => void) | undefined
  private customLabels: Partial<CatalogPickerLabels> | undefined
  private assignedValue: string | undefined
  /** What a form reset returns to without `default-value`. */
  private initialValue: string | undefined
  private stopI18n: (() => void) | undefined
  private listCache = new Map<string, readonly string[]>()

  protected abstract readonly pickerConfig: CatalogPickerConfig<TOptions>
  protected abstract buildDomainOptions(): Partial<TOptions>

  constructor() {
    super()
    uid += 1
    this.pickerId = `um-pick-${uid}`
  }

  protected parseListAttr(name: string): readonly string[] | undefined {
    const prop = this.listCache.get(name)
    if (prop !== undefined) return prop
    return parseList(this.getAttribute(name))
  }

  protected setListProp(name: string, value: readonly string[] | undefined): void {
    if (value === undefined) this.listCache.delete(name)
    else this.listCache.set(name, value)
    this.syncView()
  }

  /** Current code. Assigning one replaces the user's choice and fires no event. */
  get value(): string { return this.state?.value ?? this.assignedValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.assignedValue = next
    this.state?.setValue(next)
    this.syncView()
  }

  get preferred(): readonly string[] | undefined { return this.parseListAttr('preferred') }
  set preferred(next: readonly string[] | undefined) { this.setListProp('preferred', next) }

  get labels(): Partial<CatalogPickerLabels> | undefined { return this.customLabels }
  set labels(next: Partial<CatalogPickerLabels> | undefined) {
    this.customLabels = next
    this.syncView()
  }

  protected buildOptions(): TOptions {
    const rawBehavior = this.getAttribute('validation-behavior')
    const validationBehavior: ValidationBehavior | undefined = rawBehavior === 'aria' || rawBehavior === 'native' ? rawBehavior : undefined
    return {
      defaultValue: this.getAttribute('default-value') ?? this.initialValue,
      locale: this.getAttribute('locale') ?? undefined,
      clearable: this.hasAttribute('clearable'),
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: this.getAttribute('label') ?? undefined,
      placeholder: this.getAttribute('placeholder') ?? undefined,
      ariaLabel: this.getAttribute('aria-label') ?? undefined,
      ariaLabelledby: this.getAttribute('aria-labelledby') ?? undefined,
      ariaDescribedby: this.getAttribute('aria-describedby') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      errorMessage: this.getAttribute('error-message') ?? undefined,
      validationBehavior,
      labels: this.customLabels,
      i18n: getElementI18n(this),
      ...this.buildDomainOptions(),
    } as TOptions
  }

  connectedCallback(): void {
    const prefix = this.pickerConfig.prefix
    if (!this.root) {
      this.upgradeProps(['value', 'preferred', 'labels'])
      this.initialValue = this.assignedValue ?? this.getAttribute('value') ?? undefined
      this.state = new CatalogPickerState(this.pickerId, this.pickerConfig, this.buildOptions())
      if (this.initialValue !== undefined) this.state.setValue(this.initialValue)
      this.root = this.buildDom(prefix)
      this.append(this.root)
    }
    this.syncView()
    if (!this.disconnectBinding && this.root && this.state) {
      this.disconnectBinding = connectCatalogPicker(this.root, this.state, {
        onValueChange: value => {
          this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
        },
        onOpenChange: open => {
          this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true }))
        },
        render: () => this.patch(),
      })
    }
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.syncView())
  }

  disconnectedCallback(): void {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.disconnectBinding?.()
    this.disconnectBinding = undefined
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null): void {
    if (name === 'value') {
      this.assignedValue = value ?? undefined
      this.state?.setValue(value ?? '')
    }
    this.syncView()
  }

  protected upgradeProps(names: readonly string[]): void {
    for (const name of names) {
      const own = Object.getOwnPropertyDescriptor(this, name)
      if (!own) continue
      delete (this as unknown as Record<string, unknown>)[name]
      Object.assign(this, { [name]: own.value })
    }
  }

  protected syncView(): void {
    if (!this.state || !this.root) return
    this.state.sync(this.buildOptions())
    this.patch()
    syncCatalogPicker(this.root, this.state)
  }

  private buildDom(prefix: string): HTMLDivElement {
    const doc = this.ownerDocument
    const root = doc.createElement('div')
    root.className = `catalog-picker ${prefix}`
    root.append(
      createElement('label', { id: `${this.pickerId}-label`, for: `${this.pickerId}-trigger`, class: 'catalog-picker-label', hidden: '' }),
      createElement('div', { class: 'catalog-picker-control' },
        createElement('button', { type: 'button', id: `${this.pickerId}-trigger`, class: 'catalog-picker-trigger', role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': `${this.pickerId}-popup` },
          createElement('span', { class: 'catalog-picker-trigger-main' }),
          createElement('span', { class: 'catalog-picker-code', dir: 'ltr', hidden: '' }),
          chevron(),
        ),
        createElement('button', { type: 'button', class: 'catalog-picker-clear', hidden: '' }, '×'),
        createElement('input', { type: 'text', class: 'catalog-picker-value', tabindex: '-1', 'aria-hidden': 'true', autocomplete: 'off' }),
      ),
      createElement('div', { id: `${this.pickerId}-popup`, class: 'catalog-picker-popup', popover: 'manual', role: 'dialog', hidden: '' },
        createElement('input', { type: 'text', class: 'catalog-picker-search', role: 'combobox', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${this.pickerId}-list` }),
        createElement('div', { id: `${this.pickerId}-list`, class: 'catalog-picker-list', role: 'listbox', hidden: '' }),
        createElement('p', { class: 'catalog-picker-empty', 'aria-hidden': 'true', hidden: '' }),
      ),
      createElement('p', { id: `${this.pickerId}-description`, class: 'catalog-picker-description', hidden: '' }),
      createElement('p', { id: `${this.pickerId}-error`, class: 'catalog-picker-error', 'aria-live': 'polite', hidden: '' }),
      createElement('p', { class: 'catalog-picker-status', role: 'status' }),
    )
    return root
  }

  private patch(): void {
    if (!this.root || !this.state) return
    const { view } = this.state
    const root = this.root
    const setAttr = (el: Element, name: string, val: string | undefined) => {
      if (val === undefined) el.removeAttribute(name)
      else el.setAttribute(name, val)
    }

    setAttr(root, 'data-variant', this.getAttribute('variant') ?? 'flat')
    setAttr(root, 'data-size', this.getAttribute('size') ?? 'md')
    setAttr(root, 'data-radius', this.getAttribute('radius') ?? undefined)
    setAttr(root, 'data-full-width', this.getAttribute('full-width') === 'false' ? undefined : 'true')
    setAttr(root, 'data-disabled', this.hasAttribute('disabled') ? 'true' : undefined)
    setAttr(root, 'data-required', this.hasAttribute('required') ? 'true' : undefined)
    setAttr(root, 'data-invalid', view.error ? 'true' : undefined)

    const labelEl = root.querySelector<HTMLLabelElement>(`.catalog-picker-label`)!
    const labelText = this.getAttribute('label') ?? ''
    labelEl.hidden = !labelText
    labelEl.textContent = labelText

    const trigger = root.querySelector<HTMLButtonElement>(`.catalog-picker-trigger`)!
    trigger.disabled = this.hasAttribute('disabled')
    setAttr(trigger, 'aria-required', this.hasAttribute('required') ? 'true' : undefined)
    setAttr(trigger, 'aria-readonly', this.hasAttribute('readonly') ? 'true' : undefined)
    setAttr(trigger, 'aria-invalid', view.error ? 'true' : undefined)
    trigger.setAttribute('aria-expanded', String(view.open))
    setAttr(trigger, 'data-empty', view.empty ? 'true' : undefined)
    setAttr(trigger, 'aria-label', view.triggerLabel)
    setAttr(trigger, 'aria-labelledby', view.triggerLabelledby)
    setAttr(trigger, 'aria-describedby', view.describedBy)

    const triggerMain = root.querySelector<HTMLElement>(`.catalog-picker-trigger-main`)!
    triggerMain.replaceChildren()
    if (view.selected?.badge) {
      const badge = this.ownerDocument.createElement('span')
      badge.className = `catalog-picker-badge`
      badge.setAttribute('aria-hidden', 'true')
      badge.textContent = view.selected.badge
      triggerMain.append(badge)
    }
    const textSpan = this.ownerDocument.createElement('span')
    textSpan.textContent = view.displayText
    triggerMain.append(textSpan)

    const triggerCode = root.querySelector<HTMLElement>(`.catalog-picker-trigger > .catalog-picker-code`)!
    if (view.selected?.trailing) {
      triggerCode.hidden = false
      triggerCode.dir = view.selected.trailingDir ?? 'ltr'
      triggerCode.textContent = view.selected.trailing
    } else {
      triggerCode.hidden = true
      triggerCode.textContent = ''
    }

    const clearBtn = root.querySelector<HTMLButtonElement>(`.catalog-picker-clear`)!
    clearBtn.hidden = !view.showClear
    clearBtn.setAttribute('aria-label', view.labels.clear)

    const hidden = root.querySelector<HTMLInputElement>(`.catalog-picker-value`)!
    const formName = this.getAttribute('name')
    if (formName) hidden.name = formName
    else hidden.removeAttribute('name')
    hidden.disabled = this.hasAttribute('disabled')
    hidden.required = view.required
    if (hidden.value !== view.value) hidden.value = view.value

    const popup = root.querySelector<HTMLElement>(`.catalog-picker-popup`)!
    popup.setAttribute('aria-label', view.name)

    const search = root.querySelector<HTMLInputElement>(`.catalog-picker-search`)!
    search.setAttribute('aria-label', view.labels.search)
    search.placeholder = view.labels.search
    search.setAttribute('aria-expanded', String(view.entries.length > 0))
    setAttr(search, 'aria-activedescendant', view.activeId)

    const list = root.querySelector<HTMLElement>(`.catalog-picker-list`)!
    list.setAttribute('aria-label', view.name)
    list.hidden = view.entries.length === 0
    this.patchList(list, view.entries)

    const empty = root.querySelector<HTMLElement>(`.catalog-picker-empty`)!
    empty.hidden = view.entries.length > 0
    empty.textContent = view.labels.empty

    const descEl = root.querySelector<HTMLElement>(`.catalog-picker-description`)!
    const descText = this.getAttribute('description') ?? ''
    descEl.hidden = !descText
    descEl.textContent = descText

    const errorEl = root.querySelector<HTMLElement>(`.catalog-picker-error`)!
    errorEl.hidden = !view.error
    errorEl.textContent = view.error

    const statusEl = root.querySelector<HTMLElement>(`.catalog-picker-status`)!
    statusEl.textContent = view.status
  }

  /** Keeps the rows that stay, so that their scroll position and the screen reader's place in them stay too. */
  private patchList(list: HTMLElement, entries: readonly CatalogPickerEntry[]): void {
    const rows = new Map(Array.from(list.children, row => [(row as HTMLElement).dataset.value!, row as HTMLElement]))
    const text = (className: string, content: string) => {
      const span = this.ownerDocument.createElement('span')
      span.className = `catalog-picker-${className}`
      span.textContent = content
      return span
    }
    const wanted = new Set(entries.map(entry => entry.value))
    for (const [value, row] of rows) if (!wanted.has(value)) row.remove()
    let cursor = list.firstElementChild
    for (const entry of entries) {
      let row = rows.get(entry.value)
      const content = JSON.stringify([entry.badge, entry.label, entry.secondary])
      if (!row || row.dataset.content !== content) {
        const next = this.ownerDocument.createElement('div')
        next.className = 'catalog-picker-option'
        next.setAttribute('role', 'option')
        next.dataset.value = entry.value
        next.dataset.content = content
        if (entry.badge) {
          const badge = text('badge', entry.badge)
          badge.setAttribute('aria-hidden', 'true')
          next.append(badge)
        }
        if (entry.secondary) {
          const secondary = text('secondary', entry.secondary)
          if (entry.secondaryLang) {
            secondary.lang = entry.secondaryLang
            secondary.dir = 'auto'
          }
          const both = text('option-text', '')
          both.append(text('option-label', entry.label), secondary)
          next.append(both)
        } else {
          next.append(text('option-label', entry.label))
        }
        if (row && row === cursor) cursor = row.nextElementSibling
        row?.remove()
        row = next
      }
      row.id = entry.id
      row.setAttribute('aria-selected', String(entry.selected))
      if (entry.active) row.dataset.active = 'true'
      else delete row.dataset.active
      if (entry.disabled) row.setAttribute('aria-disabled', 'true')
      else row.removeAttribute('aria-disabled')
      const code = row.querySelector<HTMLElement>(':scope > .catalog-picker-code')
      if (!entry.trailing) code?.remove()
      else if (!code) {
        const added = text('code', entry.trailing)
        added.dir = entry.trailingDir ?? 'ltr'
        row.append(added)
      } else if (code.textContent !== entry.trailing) code.textContent = entry.trailing
      if (row === cursor) cursor = cursor.nextElementSibling
      else list.insertBefore(row, cursor)
    }
  }
}
