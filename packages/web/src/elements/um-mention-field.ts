import { connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type { MentionEntry, MentionFieldLabels, MentionFieldOptions, MentionItem, ValidationBehavior } from '@umstack/core'
import '@umstack/core/css/mention-field'
import { createElement } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { MentionFieldLabels, MentionFieldOptions, MentionItem, MentionMatch } from '@umstack/core'

let uid = 0

function parseJsonItems(raw: string | null): MentionItem[] | undefined {
  if (!raw?.trim()) return undefined
  try {
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as MentionItem[]) : undefined
  } catch {
    return undefined
  }
}

/** Textarea with `@` mention suggestions. Fires `um-value-change` and `um-select`. */
export class UmMentionField extends HTMLElement {
  static observedAttributes = [
    'value', 'default-value', 'items', 'trigger', 'triggers', 'allow-spaces', 'max-suggestions', 'rows', 'locale',
    'name', 'mentions-name', 'label', 'placeholder', 'description', 'error-message',
    'required', 'disabled', 'readonly', 'validation-behavior', 'variant', 'size', 'radius', 'full-width',
    'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private readonly fieldId: string
  private state: MentionFieldState | undefined
  private root: HTMLDivElement | undefined
  private disconnectBinding: (() => void) | undefined
  private itemList: readonly MentionItem[] | undefined
  private customLabels: Partial<MentionFieldLabels> | undefined
  private loader: MentionFieldOptions['loadItems']
  private assignedValue: string | undefined
  /** What a form reset returns to without `default-value`. */
  private initialValue: string | undefined
  private stopI18n: (() => void) | undefined

  constructor() {
    super()
    uid += 1
    this.fieldId = `um-mf-${uid}`
  }

  /** Current text. Assigning one replaces what the user typed and fires no event. */
  get value(): string { return this.state?.value ?? this.assignedValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.assignedValue = next
    this.state?.setValue(next)
    this.syncView()
  }

  get items(): readonly MentionItem[] { return this.itemList ?? parseJsonItems(this.getAttribute('items')) ?? [] }
  set items(next: readonly MentionItem[]) {
    this.itemList = next
    this.syncView()
  }

  /** Loads people from a server for the text after the trigger. */
  get loadItems(): MentionFieldOptions['loadItems'] { return this.loader }
  set loadItems(next: MentionFieldOptions['loadItems']) {
    this.loader = next
    this.syncView()
  }

  get labels(): Partial<MentionFieldLabels> | undefined { return this.customLabels }
  set labels(next: Partial<MentionFieldLabels> | undefined) {
    this.customLabels = next
    this.syncView()
  }

  private options(): MentionFieldOptions {
    const rawBehavior = this.getAttribute('validation-behavior')
    const validationBehavior: ValidationBehavior | undefined = rawBehavior === 'aria' || rawBehavior === 'native' ? rawBehavior : undefined
    const rowsAttr = this.getAttribute('rows')
    const maxAttr = this.getAttribute('max-suggestions')
    return {
      defaultValue: this.getAttribute('default-value') ?? this.initialValue,
      items: this.items,
      loadItems: this.loader,
      trigger: this.getAttribute('trigger') ?? undefined,
      triggers: this.getAttribute('triggers')?.split(/\s+/).filter(Boolean),
      allowSpaces: this.hasAttribute('allow-spaces'),
      maxSuggestions: maxAttr ? Number(maxAttr) || undefined : undefined,
      rows: rowsAttr ? Number(rowsAttr) || undefined : undefined,
      locale: this.getAttribute('locale') ?? undefined,
      placeholder: this.getAttribute('placeholder') ?? undefined,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: this.getAttribute('label') ?? undefined,
      ariaLabel: this.getAttribute('aria-label') ?? undefined,
      ariaLabelledby: this.getAttribute('aria-labelledby') ?? undefined,
      ariaDescribedby: this.getAttribute('aria-describedby') ?? undefined,
      description: this.getAttribute('description') ?? undefined,
      errorMessage: this.getAttribute('error-message') ?? undefined,
      validationBehavior,
      labels: this.customLabels,
      i18n: getElementI18n(this),
    }
  }

  connectedCallback(): void {
    if (!this.root) {
      for (const name of ['value', 'items', 'loadItems', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete (this as unknown as Record<string, unknown>)[name]
        Object.assign(this, { [name]: own.value })
      }
      this.initialValue = this.assignedValue ?? this.getAttribute('value') ?? undefined
      this.state = new MentionFieldState(this.fieldId, this.options())
      if (this.initialValue !== undefined) this.state.setValue(this.initialValue)
      const root = this.ownerDocument.createElement('div')
      root.className = 'mention-field'
      root.append(
        createElement('label', { id: `${this.fieldId}-label`, for: `${this.fieldId}-input`, class: 'mention-field-label', hidden: '' }),
        createElement('div', { class: 'mention-field-control' },
          createElement('textarea', { id: `${this.fieldId}-input`, class: 'mention-field-input', role: 'combobox', 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${this.fieldId}-list` }),
        ),
        createElement('div', { id: `${this.fieldId}-popup`, class: 'mention-field-popup', popover: 'manual', hidden: '' },
          createElement('div', { id: `${this.fieldId}-list`, class: 'mention-field-list', role: 'listbox', hidden: '' }),
          createElement('p', { class: 'mention-field-empty', hidden: '' }),
        ),
        createElement('input', { type: 'hidden', class: 'mention-field-mentions' }),
        createElement('p', { id: `${this.fieldId}-description`, class: 'mention-field-description', hidden: '' }),
        createElement('p', { id: `${this.fieldId}-error`, class: 'mention-field-error', 'aria-live': 'polite', hidden: '' }),
        createElement('p', { class: 'mention-field-status', role: 'status' }),
      )
      this.root = root
      this.append(root)
    }
    this.syncView()
    if (!this.disconnectBinding && this.root && this.state) {
      this.disconnectBinding = connectMentionField(this.root, this.state, {
        onValueChange: (value, mentions) => {
          this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value, mentions }, bubbles: true, composed: true }))
        },
        onSelect: item => {
          this.dispatchEvent(new CustomEvent('um-select', { detail: { item }, bubbles: true, composed: true }))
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

  private syncView(): void {
    if (!this.state || !this.root) return
    this.state.sync(this.options())
    this.patch()
    syncMentionField(this.root, this.state)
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

    const labelEl = root.querySelector<HTMLLabelElement>('.mention-field-label')!
    const labelText = this.getAttribute('label') ?? ''
    labelEl.hidden = !labelText
    labelEl.textContent = labelText

    const textarea = root.querySelector<HTMLTextAreaElement>('.mention-field-input')!
    const nameAttr = this.getAttribute('name')
    if (nameAttr) textarea.name = nameAttr
    else textarea.removeAttribute('name')
    textarea.rows = view.rows
    textarea.placeholder = this.getAttribute('placeholder') ?? ''
    textarea.disabled = this.hasAttribute('disabled')
    textarea.readOnly = this.hasAttribute('readonly')
    textarea.required = view.behavior === 'native' && this.hasAttribute('required')
    textarea.setAttribute('aria-expanded', String(view.expanded))
    setAttr(textarea, 'aria-activedescendant', view.activeId)
    setAttr(textarea, 'aria-label', view.inputLabel)
    setAttr(textarea, 'aria-labelledby', view.inputLabelledby)
    setAttr(textarea, 'aria-describedby', view.describedBy)
    setAttr(textarea, 'aria-invalid', view.error ? 'true' : undefined)
    setAttr(textarea, 'aria-required', view.behavior === 'aria' && this.hasAttribute('required') ? 'true' : undefined)

    const hidden = root.querySelector<HTMLInputElement>('.mention-field-mentions')!
    const mentionsName = this.getAttribute('mentions-name')
    if (mentionsName) hidden.name = mentionsName
    else hidden.removeAttribute('name')
    hidden.disabled = this.hasAttribute('disabled')

    const list = root.querySelector<HTMLElement>('.mention-field-list')!
    list.setAttribute('aria-label', view.labels.suggestions)
    list.hidden = !view.expanded
    this.patchList(list, view.entries)
    const message = root.querySelector<HTMLElement>('.mention-field-empty')!
    message.hidden = !view.message
    message.textContent = view.message

    const descEl = root.querySelector<HTMLElement>('.mention-field-description')!
    const descText = this.getAttribute('description') ?? ''
    descEl.hidden = !descText
    descEl.textContent = descText

    const errorEl = root.querySelector<HTMLElement>('.mention-field-error')!
    errorEl.hidden = !view.error
    errorEl.textContent = view.error

    const statusEl = root.querySelector<HTMLElement>('.mention-field-status')!
    statusEl.textContent = view.status
  }

  /** Keeps the rows that stay: a row that is replaced between press and release gets no click. */
  private patchList(list: HTMLElement, entries: readonly MentionEntry[]): void {
    const text = (className: string, content: string) => {
      const span = this.ownerDocument.createElement('span')
      span.className = `mention-field-option-${className}`
      span.textContent = content
      return span
    }
    const rows = new Map(Array.from(list.children, row => [(row as HTMLElement).dataset.key!, row as HTMLElement]))
    const next = entries.map(entry => {
      const key = JSON.stringify([entry.value, entry.label, entry.description, entry.handleText])
      let row = rows.get(key)
      if (!row) {
        row = this.ownerDocument.createElement('div')
        row.className = 'mention-field-option'
        row.setAttribute('role', 'option')
        row.dataset.key = key
        row.dataset.value = entry.value
        const main = text('main', '')
        main.append(text('label', entry.label))
        if (entry.description) main.append(text('description', entry.description))
        const handle = text('handle', entry.handleText)
        handle.dir = 'ltr'
        row.append(main, handle)
      }
      row.id = entry.id
      row.setAttribute('aria-selected', String(entry.active))
      if (entry.active) row.dataset.active = 'true'
      else delete row.dataset.active
      if (entry.disabled) row.setAttribute('aria-disabled', 'true')
      else row.removeAttribute('aria-disabled')
      return row
    })
    if (next.length !== list.children.length || next.some((row, index) => row !== list.children[index])) list.replaceChildren(...next)
  }
}
