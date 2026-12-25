import { connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type { MentionFieldLabels, MentionFieldOptions, MentionItem, ValidationBehavior } from '@umstack/core'
import '@umstack/core/css/mention-field'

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
    'value', 'default-value', 'items', 'trigger', 'max-suggestions', 'rows', 'locale',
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
  private controlledValue: string | undefined

  constructor() {
    super()
    uid += 1
    this.fieldId = `um-mf-${uid}`
  }

  get value(): string { return this.state?.value ?? this.controlledValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.controlledValue = next
    this.syncView()
  }

  get items(): readonly MentionItem[] { return this.itemList ?? parseJsonItems(this.getAttribute('items')) ?? [] }
  set items(next: readonly MentionItem[]) {
    this.itemList = next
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
    const attrValue = this.getAttribute('value')
    const rowsAttr = this.getAttribute('rows')
    const maxAttr = this.getAttribute('max-suggestions')
    return {
      value: this.controlledValue !== undefined ? this.controlledValue : (attrValue ?? undefined),
      defaultValue: this.getAttribute('default-value') ?? undefined,
      items: this.items,
      trigger: this.getAttribute('trigger') ?? undefined,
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
    }
  }

  connectedCallback(): void {
    if (!this.root) {
      for (const name of ['value', 'items', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete (this as unknown as Record<string, unknown>)[name]
        Object.assign(this, { [name]: own.value })
      }
      this.state = new MentionFieldState(this.fieldId, this.options())
      const root = this.ownerDocument.createElement('div')
      root.className = 'mention-field'
      root.innerHTML = `
        <label id="${this.fieldId}-label" for="${this.fieldId}-input" class="mention-field-label" hidden></label>
        <div class="mention-field-control">
          <textarea id="${this.fieldId}-input" class="mention-field-input" role="combobox" aria-autocomplete="list" aria-haspopup="listbox" aria-expanded="false" aria-controls="${this.fieldId}-popup"></textarea>
        </div>
        <div id="${this.fieldId}-popup" class="mention-field-popup" popover="manual" role="listbox" hidden></div>
        <input type="hidden" class="mention-field-mentions" />
        <p id="${this.fieldId}-description" class="mention-field-description" hidden></p>
        <p id="${this.fieldId}-error" class="mention-field-error" aria-live="polite" hidden></p>
        <p class="mention-field-status" role="status"></p>
      `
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
  }

  disconnectedCallback(): void {
    this.disconnectBinding?.()
    this.disconnectBinding = undefined
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null): void {
    if (name === 'value') this.controlledValue = value ?? undefined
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
    textarea.setAttribute('aria-expanded', String(view.open))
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

    const popup = root.querySelector<HTMLElement>('.mention-field-popup')!
    popup.setAttribute('aria-label', view.labels.suggestions)
    if (view.entries.length) {
      popup.replaceChildren(...view.entries.map(entry => {
        const opt = this.ownerDocument.createElement('div')
        opt.id = entry.id
        opt.className = 'mention-field-option'
        opt.setAttribute('role', 'option')
        opt.setAttribute('aria-selected', String(entry.active))
        opt.dataset.value = entry.value
        if (entry.active) opt.dataset.active = 'true'
        if (entry.disabled) opt.setAttribute('aria-disabled', 'true')
        const main = this.ownerDocument.createElement('span')
        main.className = 'mention-field-option-main'
        const lbl = this.ownerDocument.createElement('span')
        lbl.className = 'mention-field-option-label'
        lbl.textContent = entry.label
        main.append(lbl)
        if (entry.description) {
          const desc = this.ownerDocument.createElement('span')
          desc.className = 'mention-field-option-description'
          desc.textContent = entry.description
          main.append(desc)
        }
        const handle = this.ownerDocument.createElement('span')
        handle.className = 'mention-field-option-handle'
        handle.dir = 'ltr'
        handle.textContent = entry.handleText
        opt.append(main, handle)
        return opt
      }))
    } else {
      const empty = this.ownerDocument.createElement('p')
      empty.className = 'mention-field-empty'
      empty.textContent = view.labels.empty
      popup.replaceChildren(empty)
    }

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
}
