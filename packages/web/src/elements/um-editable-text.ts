import { EditableTextController } from '@umstack/core'
import type { EditableTextLabels, EditableTextOptions } from '@umstack/core'
import { createPart, flagAttribute, numberAttribute, upgradeProperties } from './slotted.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/editable-text'

export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'

/**
 * Text that turns into an input in place (`<um-editable-text>`). Like the other fields, it keeps its own value: read or
 * assign `value`. Set `onSave` to store the text. Fires `um-value-change` with `{ value }` after a save and
 * `um-editing-change` with `{ editing }`.
 */
export class UmEditableText extends HTMLElement {
  static observedAttributes = [
    'default-value', 'name', 'label', 'description', 'error-message', 'placeholder', 'max-length', 'required', 'disabled',
    'read-only', 'blur-behavior', 'aria-label', 'aria-labelledby', 'aria-describedby',
  ]

  private _labels: Partial<EditableTextLabels> | undefined
  private saveHandler: EditableTextOptions['onSave']
  private root: HTMLElement | undefined
  private controller: EditableTextController | undefined
  private assigned: string | undefined
  private opened = false
  private stopI18n: (() => void) | undefined

  /** The saved text. Assigning it fires no event. */
  get value(): string { return this.controller ? this.controller.value : this.assigned ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this.assigned = value
    if (this.controller) this.controller.setValue(value)
  }
  /** Whether the input is open. Assigning it fires no event, and `false` drops what was typed. */
  get editing(): boolean { return this.controller ? this.controller.editing : this.opened }
  set editing(editing: boolean) {
    this.opened = editing
    if (this.controller) this.controller.setEditing(editing)
  }
  get labels(): Partial<EditableTextLabels> | undefined { return this._labels }
  set labels(value: Partial<EditableTextLabels> | undefined) { this._labels = value; this.sync() }
  /** Stores the new text. Return a promise to keep the input open and busy, and `{ error }` to refuse the text. */
  get onSave(): EditableTextOptions['onSave'] { return this.saveHandler }
  set onSave(handler: EditableTextOptions['onSave']) { this.saveHandler = handler }

  connectedCallback() {
    if (!this.controller) {
      upgradeProperties(this, ['value', 'editing', 'labels', 'onSave'])
      this.root = createPart('span', 'editable-text')
      this.append(this.root)
      this.controller = new EditableTextController(this.root, () => this.readOptions())
      if (this.assigned !== undefined) this.controller.setValue(this.assigned)
      this.controller.setEditing(this.opened)
    }
    this.controller.connect()
    if (this.stopI18n) this.stopI18n()
    this.stopI18n = observeElementI18n(this, () => this.sync())
  }

  disconnectedCallback() {
    if (this.stopI18n) this.stopI18n()
    this.stopI18n = undefined
    if (this.controller) this.controller.disconnect()
  }

  attributeChangedCallback() { this.sync() }

  private sync() { if (this.controller) this.controller.sync() }

  private readOptions(): EditableTextOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: text('default-value'),
      name: text('name'),
      label: text('label'),
      description: text('description'),
      errorMessage: text('error-message'),
      placeholder: text('placeholder'),
      maxLength: numberAttribute(this, 'max-length'),
      required: flagAttribute(this, 'required'),
      disabled: flagAttribute(this, 'disabled'),
      readOnly: flagAttribute(this, 'read-only'),
      blurBehavior: text('blur-behavior') as EditableTextOptions['blurBehavior'],
      'aria-label': text('aria-label'),
      'aria-labelledby': text('aria-labelledby'),
      'aria-describedby': text('aria-describedby'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onSave: this.saveHandler,
      onValueChange: value => this.emit('um-value-change', { value }),
      onEditingChange: editing => this.emit('um-editing-change', { editing }),
    }
  }

  private emit(type: string, detail: object) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
