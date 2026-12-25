import { CatalogPickerState, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type { CatalogPickerConfig, CatalogPickerLabels, CatalogPickerOptions, ValidationBehavior } from '@umstack/core'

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
  private controlledValue: string | undefined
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

  get value(): string { return this.state?.value ?? this.controlledValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.controlledValue = next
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
    const attrValue = this.getAttribute('value')
    const rawBehavior = this.getAttribute('validation-behavior')
    const validationBehavior: ValidationBehavior | undefined = rawBehavior === 'aria' || rawBehavior === 'native' ? rawBehavior : undefined
    return {
      value: this.controlledValue !== undefined ? this.controlledValue : (attrValue ?? undefined),
      defaultValue: this.getAttribute('default-value') ?? undefined,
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
      ...this.buildDomainOptions(),
    } as TOptions
  }

  connectedCallback(): void {
    const prefix = this.pickerConfig.prefix
    if (!this.root) {
      this.upgradeProps(['value', 'preferred', 'labels'])
      this.state = new CatalogPickerState(this.pickerId, this.pickerConfig, this.buildOptions())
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
  }

  disconnectedCallback(): void {
    this.disconnectBinding?.()
    this.disconnectBinding = undefined
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null): void {
    if (name === 'value') this.controlledValue = value ?? undefined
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
    root.className = prefix
    root.innerHTML = `
      <label id="${this.pickerId}-label" for="${this.pickerId}-trigger" class="${prefix}-label" hidden></label>
      <div class="${prefix}-control">
        <button type="button" id="${this.pickerId}-trigger" class="${prefix}-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="${this.pickerId}-popup">
          <span class="${prefix}-trigger-main"></span>
          <span class="${prefix}-code" dir="ltr" hidden></span>
          <svg class="${prefix}-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <button type="button" class="${prefix}-clear" hidden>×</button>
        <input type="text" class="${prefix}-value" tabindex="-1" aria-hidden="true" autocomplete="off" />
      </div>
      <div id="${this.pickerId}-popup" class="${prefix}-popup" popover="manual" role="dialog" hidden>
        <input type="text" class="${prefix}-search" role="combobox" autocomplete="off" autocapitalize="none" spellcheck="false" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="${this.pickerId}-list" />
        <div id="${this.pickerId}-list" class="${prefix}-list" role="listbox" hidden></div>
        <p class="${prefix}-empty" aria-hidden="true" hidden></p>
      </div>
      <p id="${this.pickerId}-description" class="${prefix}-description" hidden></p>
      <p id="${this.pickerId}-error" class="${prefix}-error" aria-live="polite" hidden></p>
      <p class="${prefix}-status" role="status"></p>
    `
    return root
  }

  private patch(): void {
    if (!this.root || !this.state) return
    const prefix = this.pickerConfig.prefix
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

    const labelEl = root.querySelector<HTMLLabelElement>(`.${prefix}-label`)!
    const labelText = this.getAttribute('label') ?? ''
    labelEl.hidden = !labelText
    labelEl.textContent = labelText

    const trigger = root.querySelector<HTMLButtonElement>(`.${prefix}-trigger`)!
    trigger.disabled = view.locked
    trigger.setAttribute('aria-expanded', String(view.open))
    setAttr(trigger, 'data-empty', view.empty ? 'true' : undefined)
    setAttr(trigger, 'aria-label', view.triggerLabel)
    setAttr(trigger, 'aria-labelledby', view.triggerLabelledby)
    setAttr(trigger, 'aria-describedby', view.describedBy)

    const triggerMain = root.querySelector<HTMLElement>(`.${prefix}-trigger-main`)!
    triggerMain.replaceChildren()
    if (view.selected?.badge) {
      const badge = this.ownerDocument.createElement('span')
      badge.className = `${prefix}-badge`
      badge.setAttribute('aria-hidden', 'true')
      badge.textContent = view.selected.badge
      triggerMain.append(badge)
    }
    const textSpan = this.ownerDocument.createElement('span')
    textSpan.textContent = view.displayText
    triggerMain.append(textSpan)

    const triggerCode = root.querySelector<HTMLElement>(`.${prefix}-trigger > .${prefix}-code`)!
    if (view.selected?.trailing) {
      triggerCode.hidden = false
      triggerCode.dir = view.selected.trailingDir ?? 'ltr'
      triggerCode.textContent = view.selected.trailing
    } else {
      triggerCode.hidden = true
      triggerCode.textContent = ''
    }

    const clearBtn = root.querySelector<HTMLButtonElement>(`.${prefix}-clear`)!
    clearBtn.hidden = !view.showClear
    clearBtn.setAttribute('aria-label', view.labels.clear)

    const hidden = root.querySelector<HTMLInputElement>(`.${prefix}-value`)!
    const formName = this.getAttribute('name')
    if (formName) hidden.name = formName
    else hidden.removeAttribute('name')
    hidden.disabled = this.hasAttribute('disabled')
    hidden.required = view.behavior === 'native' && this.hasAttribute('required')
    if (hidden.value !== view.value) hidden.value = view.value

    const popup = root.querySelector<HTMLElement>(`.${prefix}-popup`)!
    popup.setAttribute('aria-label', view.labels.field)

    const search = root.querySelector<HTMLInputElement>(`.${prefix}-search`)!
    search.setAttribute('aria-label', view.labels.search)
    search.placeholder = view.labels.search
    search.setAttribute('aria-expanded', String(view.entries.length > 0))
    setAttr(search, 'aria-activedescendant', view.activeId)

    const list = root.querySelector<HTMLElement>(`.${prefix}-list`)!
    list.setAttribute('aria-label', view.labels.field)
    list.hidden = view.entries.length === 0
    list.replaceChildren(...view.entries.map(entry => {
      const row = this.ownerDocument.createElement('div')
      row.id = entry.id
      row.className = `${prefix}-option`
      row.setAttribute('role', 'option')
      row.setAttribute('aria-selected', String(entry.selected))
      row.dataset.value = entry.value
      if (entry.active) row.dataset.active = 'true'
      if (entry.disabled) row.setAttribute('aria-disabled', 'true')
      if (entry.badge) {
        const badge = this.ownerDocument.createElement('span')
        badge.className = `${prefix}-badge`
        badge.setAttribute('aria-hidden', 'true')
        badge.textContent = entry.badge
        row.append(badge)
      }
      if (entry.secondary) {
        const textWrap = this.ownerDocument.createElement('span')
        textWrap.className = `${prefix}-option-text`
        const primary = this.ownerDocument.createElement('span')
        primary.className = `${prefix}-option-label`
        primary.textContent = entry.label
        const secondary = this.ownerDocument.createElement('span')
        secondary.className = `${prefix}-secondary`
        if (entry.secondaryLang) {
          secondary.lang = entry.secondaryLang
          secondary.dir = 'auto'
        }
        secondary.textContent = entry.secondary
        textWrap.append(primary, secondary)
        row.append(textWrap)
      } else {
        const primary = this.ownerDocument.createElement('span')
        primary.className = `${prefix}-option-label`
        primary.textContent = entry.label
        row.append(primary)
      }
      if (entry.trailing) {
        const code = this.ownerDocument.createElement('span')
        code.className = `${prefix}-code`
        code.dir = entry.trailingDir ?? 'ltr'
        code.textContent = entry.trailing
        row.append(code)
      }
      return row
    }))

    const empty = root.querySelector<HTMLElement>(`.${prefix}-empty`)!
    empty.hidden = view.entries.length > 0
    empty.textContent = view.labels.empty

    const descEl = root.querySelector<HTMLElement>(`.${prefix}-description`)!
    const descText = this.getAttribute('description') ?? ''
    descEl.hidden = !descText
    descEl.textContent = descText

    const errorEl = root.querySelector<HTMLElement>(`.${prefix}-error`)!
    errorEl.hidden = !view.error
    errorEl.textContent = view.error

    const statusEl = root.querySelector<HTMLElement>(`.${prefix}-status`)!
    statusEl.textContent = view.status
  }
}
