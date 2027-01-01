import { EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type { EmojiItem, EmojiPickerOptions, EmojiSkinTone, ValidationBehavior } from '@umstack/core'
import '@umstack/core/css/emoji-picker'
import { createElement } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiPickerOptions, EmojiSkinTone } from '@umstack/core'

let uid = 0

/** Accessible Unicode emoji picker custom element with search, categories, skin tones, and recents. */
export class UmEmojiPicker extends HTMLElement {
  static observedAttributes = [
    'value', 'default-value', 'inline', 'skin-tone', 'default-skin-tone', 'columns', 'max-recent', 'recent-storage-key',
    'locale', 'clearable', 'required', 'disabled', 'readonly', 'name', 'label', 'placeholder',
    'description', 'error-message', 'validation-behavior', 'variant', 'size', 'radius', 'full-width',
    'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private readonly pickerId: string
  private state: EmojiPickerState | undefined
  private controller: EmojiPickerController | undefined
  private root: HTMLDivElement | undefined
  private assignedValue: string | undefined
  /** What a form reset returns to without `default-value`. */
  private initialValue: string | undefined
  private recentList: readonly string[] | undefined
  private emojiList: readonly EmojiItem[] | undefined
  private stopI18n: (() => void) | undefined
  private customLabels: EmojiPickerOptions['labels']

  constructor() {
    super()
    uid += 1
    this.pickerId = `um-ep-${uid}`
  }

  /** Current emoji. Assigning one replaces the user's choice and fires no event. */
  get value(): string { return this.state?.value ?? this.assignedValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.assignedValue = next
    this.state?.assign({ value: next })
    this.syncView()
  }

  /** Recently used emojis, the last one first. The picker adds to them. */
  get recent(): readonly string[] | undefined { return this.state?.recent ?? this.recentList }
  set recent(next: readonly string[] | undefined) {
    this.recentList = next
    this.state?.assign({ recent: next ?? [] })
    this.syncView()
  }

  get emojis(): readonly EmojiItem[] | undefined { return this.emojiList }
  set emojis(next: readonly EmojiItem[] | undefined) {
    this.emojiList = next
    this.syncView()
  }

  get labels(): EmojiPickerOptions['labels'] { return this.customLabels }
  set labels(next: EmojiPickerOptions['labels']) {
    this.customLabels = next
    this.syncView()
  }

  private options(): EmojiPickerOptions {
    const rawBehavior = this.getAttribute('validation-behavior')
    const validationBehavior: ValidationBehavior | undefined = rawBehavior === 'aria' || rawBehavior === 'native' ? rawBehavior : undefined
    const colsAttr = this.getAttribute('columns')
    const maxRecentAttr = this.getAttribute('max-recent')
    return {
      defaultValue: this.getAttribute('default-value') ?? this.initialValue,
      inline: this.hasAttribute('inline'),
      defaultRecent: this.recentList,
      recentStorageKey: this.getAttribute('recent-storage-key') ?? undefined,
      maxRecent: maxRecentAttr ? Number(maxRecentAttr) || undefined : undefined,
      defaultSkinTone: (this.getAttribute('skin-tone') ?? this.getAttribute('default-skin-tone') ?? undefined) as EmojiSkinTone | undefined,
      columns: colsAttr ? Number(colsAttr) || undefined : undefined,
      emojis: this.emojiList,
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
    }
  }

  connectedCallback(): void {
    if (!this.root) {
      for (const name of ['value', 'recent', 'emojis', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete (this as unknown as Record<string, unknown>)[name]
        Object.assign(this, { [name]: own.value })
      }
      this.initialValue = this.assignedValue ?? this.getAttribute('value') ?? undefined
      this.state = new EmojiPickerState(this.pickerId, this.options())
      this.state.assign({ value: this.initialValue })
      const inline = this.state.inline
      const root = this.ownerDocument.createElement('div')
      root.className = 'emoji-picker'
      root.append(
        createElement('label', { id: `${this.pickerId}-label`, for: `${this.pickerId}-trigger`, class: 'emoji-picker-label', hidden: '' }),
        createElement('div', { class: 'emoji-picker-control', ...inline && { hidden: '' } },
          createElement('button', { type: 'button', id: `${this.pickerId}-trigger`, class: 'emoji-picker-trigger', role: 'combobox', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': `${this.pickerId}-panel` }),
          createElement('button', { type: 'button', class: 'emoji-picker-clear', hidden: '' }, '×'),
        ),
        createElement('div', { id: `${this.pickerId}-panel`, class: 'emoji-picker-panel', ...inline ? { role: 'group' } : { popover: 'manual', role: 'dialog', hidden: '' } }),
        createElement('input', { type: 'text', class: 'emoji-picker-value', tabindex: '-1', 'aria-hidden': 'true', autocomplete: 'off' }),
        createElement('p', { id: `${this.pickerId}-description`, class: 'emoji-picker-description', hidden: '' }),
        createElement('p', { id: `${this.pickerId}-error`, class: 'emoji-picker-error', 'aria-live': 'polite', hidden: '' }),
        createElement('p', { class: 'emoji-picker-status', role: 'status' }),
      )
      this.root = root
      this.append(root)
      this.controller = new EmojiPickerController(root, this.state, {
        onValueChange: value => {
          this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
        },
        onRecentChange: recent => {
          this.dispatchEvent(new CustomEvent('um-recent-change', { detail: { recent }, bubbles: true, composed: true }))
        },
        onSkinToneChange: skinTone => {
          this.dispatchEvent(new CustomEvent('um-skin-tone-change', { detail: { skinTone }, bubbles: true, composed: true }))
        },
        render: () => this.patch(),
      })
    }
    this.patch()
    this.controller?.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.syncView())
  }

  disconnectedCallback(): void {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null): void {
    if (name === 'value') {
      this.assignedValue = value ?? undefined
      this.state?.assign({ value: value ?? '' })
    } else if (name === 'skin-tone') this.state?.assign({ skinTone: (value ?? '') as EmojiSkinTone })
    this.syncView()
  }

  private syncView(): void {
    if (!this.state || !this.root) return
    this.state.sync(this.options())
    this.patch()
    this.controller?.sync()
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

    const labelEl = root.querySelector<HTMLLabelElement>('.emoji-picker-label')!
    const labelText = this.getAttribute('label') ?? ''
    labelEl.hidden = !labelText
    labelEl.textContent = labelText
    setAttr(labelEl, 'for', view.inline ? undefined : `${this.pickerId}-trigger`)

    const control = root.querySelector<HTMLElement>('.emoji-picker-control')!
    control.hidden = view.inline

    const trigger = root.querySelector<HTMLButtonElement>('.emoji-picker-trigger')!
    trigger.disabled = this.hasAttribute('disabled')
    trigger.textContent = view.displayText
    trigger.setAttribute('aria-expanded', String(view.open))
    setAttr(trigger, 'data-empty', view.empty ? 'true' : undefined)
    setAttr(trigger, 'aria-label', view.triggerLabel)
    setAttr(trigger, 'aria-labelledby', view.triggerLabelledby)
    setAttr(trigger, 'aria-describedby', view.describedBy)
    setAttr(trigger, 'aria-required', this.hasAttribute('required') ? 'true' : undefined)
    setAttr(trigger, 'aria-readonly', this.hasAttribute('readonly') ? 'true' : undefined)
    setAttr(trigger, 'aria-invalid', view.error ? 'true' : undefined)

    const clearBtn = root.querySelector<HTMLButtonElement>('.emoji-picker-clear')!
    clearBtn.hidden = !view.showClear
    clearBtn.setAttribute('aria-label', view.labels.clear)

    const panel = root.querySelector<HTMLElement>('.emoji-picker-panel')!
    setAttr(panel, 'aria-label', view.triggerLabel ?? view.labels.field)
    setAttr(panel, 'aria-labelledby', view.triggerLabelledby)
    setAttr(panel, 'aria-describedby', view.inline ? view.describedBy : undefined)
    if (view.inline) {
      panel.removeAttribute('popover')
      panel.hidden = false
      panel.setAttribute('role', 'group')
    } else {
      panel.setAttribute('popover', 'manual')
      panel.setAttribute('role', 'dialog')
    }

    const hidden = root.querySelector<HTMLInputElement>('.emoji-picker-value')!
    const nameAttr = this.getAttribute('name')
    if (nameAttr) hidden.name = nameAttr
    else hidden.removeAttribute('name')
    hidden.disabled = this.hasAttribute('disabled')
    hidden.required = view.behavior === 'native' && this.hasAttribute('required')
    if (hidden.value !== view.value) hidden.value = view.value

    const descEl = root.querySelector<HTMLElement>('.emoji-picker-description')!
    const descText = this.getAttribute('description') ?? ''
    descEl.hidden = !descText
    descEl.textContent = descText

    const errorEl = root.querySelector<HTMLElement>('.emoji-picker-error')!
    errorEl.hidden = !view.error
    errorEl.textContent = view.error

    const statusEl = root.querySelector<HTMLElement>('.emoji-picker-status')!
    statusEl.textContent = view.status
  }
}
