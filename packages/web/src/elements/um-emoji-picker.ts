import { EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type { EmojiItem, EmojiPickerOptions, EmojiSkinTone, ValidationBehavior } from '@umstack/core'
import '@umstack/core/css/emoji-picker'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiPickerOptions, EmojiSkinTone } from '@umstack/core'

let uid = 0

/** Accessible Unicode emoji picker custom element with search, categories, skin tones, and recents. */
export class UmEmojiPicker extends HTMLElement {
  static observedAttributes = [
    'value', 'default-value', 'inline', 'skin-tone', 'default-skin-tone', 'columns', 'max-recent',
    'locale', 'clearable', 'required', 'disabled', 'readonly', 'name', 'label', 'placeholder',
    'description', 'error-message', 'validation-behavior', 'variant', 'size', 'radius', 'full-width',
    'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private readonly pickerId: string
  private state: EmojiPickerState | undefined
  private controller: EmojiPickerController | undefined
  private root: HTMLDivElement | undefined
  private controlledValue: string | undefined
  private recentList: readonly string[] | undefined
  private emojiList: readonly EmojiItem[] | undefined
  private customLabels: EmojiPickerOptions['labels']

  constructor() {
    super()
    uid += 1
    this.pickerId = `um-ep-${uid}`
  }

  get value(): string { return this.state?.value ?? this.controlledValue ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(next: string) {
    this.controlledValue = next
    this.syncView()
  }

  get recent(): readonly string[] | undefined { return this.recentList }
  set recent(next: readonly string[] | undefined) {
    this.recentList = next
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
    const attrValue = this.getAttribute('value')
    const toneAttr = this.getAttribute('skin-tone')
    const defToneAttr = this.getAttribute('default-skin-tone')
    const colsAttr = this.getAttribute('columns')
    const maxRecentAttr = this.getAttribute('max-recent')
    return {
      value: this.controlledValue !== undefined ? this.controlledValue : (attrValue ?? undefined),
      defaultValue: this.getAttribute('default-value') ?? undefined,
      inline: this.hasAttribute('inline'),
      recent: this.recentList,
      maxRecent: maxRecentAttr ? Number(maxRecentAttr) || undefined : undefined,
      skinTone: toneAttr !== null ? (toneAttr as EmojiSkinTone) : undefined,
      defaultSkinTone: defToneAttr !== null ? (defToneAttr as EmojiSkinTone) : undefined,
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
      this.state = new EmojiPickerState(this.pickerId, this.options())
      const inline = this.state.inline
      const root = this.ownerDocument.createElement('div')
      root.className = 'emoji-picker'
      root.innerHTML = `
        <label id="${this.pickerId}-label" for="${this.pickerId}-trigger" class="emoji-picker-label" hidden></label>
        <div class="emoji-picker-control" ${inline ? 'hidden' : ''}>
          <button type="button" id="${this.pickerId}-trigger" class="emoji-picker-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="${this.pickerId}-panel"></button>
          <button type="button" class="emoji-picker-clear" hidden>×</button>
        </div>
        <div id="${this.pickerId}-panel" class="emoji-picker-panel" ${inline ? 'role="group"' : 'popover="manual" role="dialog" hidden'}></div>
        <input type="text" class="emoji-picker-value" tabindex="-1" aria-hidden="true" autocomplete="off" />
        <p id="${this.pickerId}-description" class="emoji-picker-description" hidden></p>
        <p id="${this.pickerId}-error" class="emoji-picker-error" aria-live="polite" hidden></p>
        <p class="emoji-picker-status" role="status"></p>
      `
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
  }

  disconnectedCallback(): void {
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null): void {
    if (name === 'value') this.controlledValue = value ?? undefined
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

    const control = root.querySelector<HTMLElement>('.emoji-picker-control')!
    control.hidden = view.inline

    const trigger = root.querySelector<HTMLButtonElement>('.emoji-picker-trigger')!
    trigger.disabled = view.locked
    trigger.textContent = view.displayText
    trigger.setAttribute('aria-expanded', String(view.open))
    setAttr(trigger, 'data-empty', view.empty ? 'true' : undefined)
    setAttr(trigger, 'aria-label', view.triggerLabel)
    setAttr(trigger, 'aria-labelledby', view.triggerLabelledby)
    setAttr(trigger, 'aria-describedby', view.describedBy)

    const clearBtn = root.querySelector<HTMLButtonElement>('.emoji-picker-clear')!
    clearBtn.hidden = !view.showClear
    clearBtn.setAttribute('aria-label', view.labels.clear)

    const panel = root.querySelector<HTMLElement>('.emoji-picker-panel')!
    setAttr(panel, 'aria-label', view.triggerLabel ?? view.labels.field)
    setAttr(panel, 'aria-labelledby', view.triggerLabelledby)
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
