import '@umstack/core/css/text-editor'
import { accessibilityAttributes, connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { TextEditorFeature, TextEditorLabels, TextEditorOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { TextEditorFeature, TextEditorLabels }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** Small rich-text editor with bold, italic, lists, validated links, safe HTML paste, and Ukrainian IME handling. Emits `um-value-change`. */
export class UmTextEditor extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes,
    'value', 'default-value', 'name', 'placeholder', 'max-length', 'features',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-text-editor-${++UmTextEditor._counter}`
  private _state: TextEditorState | undefined
  private _disconnect: (() => void) | undefined
  private _labels: Partial<TextEditorLabels> | undefined
  private _features: readonly TextEditorFeature[] | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'text-editor')
  private readonly _label = el('label', 'text-editor-label')
  private readonly _frame = el('div', 'text-editor-frame')
  private readonly _toolbar = el('div', 'text-editor-toolbar')
  private readonly _linkBar = el('div', 'text-editor-link-bar')
  private readonly _linkUrlLabel = el('label', 'text-editor-link-label')
  private readonly _linkUrl = el('input', 'text-editor-link-input text-editor-link-url')
  private readonly _linkTextLabel = el('label', 'text-editor-link-label')
  private readonly _linkText = el('input', 'text-editor-link-input text-editor-link-text')
  private readonly _linkApply = el('button', 'text-editor-link-button')
  private readonly _linkRemove = el('button', 'text-editor-link-button')
  private readonly _linkCancel = el('button', 'text-editor-link-button')
  private readonly _linkError = el('p', 'text-editor-link-error')
  private readonly _surface = el('div', 'text-editor-surface')
  private readonly _footer = el('div', 'text-editor-footer')
  private readonly _helper = el('div', 'text-editor-helper')
  private readonly _description = el('p', 'text-editor-description')
  private readonly _error = el('p', 'text-editor-error')
  private readonly _count = el('span', 'text-editor-count')
  private readonly _validity = el('input', 'text-editor-validity')
  private readonly _hidden = el('input', 'text-editor-value')
  private readonly _status = el('p', 'text-editor-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new TextEditorState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectTextEditor(this._root, this._state, {
      onValueChange: value => this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true })),
      render: () => this._render(),
    })
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._render())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, prev: string | null, next: string | null) {
    if (!this._state || prev === next) return
    if (name === 'value') this._state.setValue(next ?? '')
    this._render()
  }

  get value(): string {
    return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
  }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get labels(): Partial<TextEditorLabels> { return this._labels ?? {} }
  set labels(labels: Partial<TextEditorLabels> | undefined) {
    this._labels = labels
    this._render()
  }

  get features(): readonly TextEditorFeature[] | undefined { return this._features }
  set features(features: readonly TextEditorFeature[] | undefined) {
    this._features = features
    this._render()
  }

  checkValidity() { return this._validity.checkValidity() }
  reportValidity() { return this._validity.reportValidity() }
  override focus(options?: FocusOptions) { this._surface.focus(options) }

  private _options(): TextEditorOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const maxLenRaw = attr('max-length')
    const maxLength = maxLenRaw !== undefined && maxLenRaw !== '' ? Number.parseInt(maxLenRaw, 10) : undefined
    const featuresAttr = attr('features')?.split(/[\s,]+/).filter(Boolean) as TextEditorFeature[] | undefined
    return {
      defaultValue: attr('value') ?? attr('default-value') ?? '',
      features: this._features ?? (featuresAttr?.length ? featuresAttr : undefined),
      placeholder: attr('placeholder'),
      maxLength: Number.isFinite(maxLength) ? maxLength : undefined,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: attr('label'),
      ariaLabel: attr('aria-label'),
      ariaLabelledby: attr('aria-labelledby'),
      ariaDescribedby: attr('aria-describedby'),
      description: attr('description'),
      errorMessage: attr('error-message'),
      validationBehavior: attr('validation-behavior') as ValidationBehavior | undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
    }
  }

  private _build() {
    const id = this._baseId
    this._label.id = `${id}-label`
    this._toolbar.setAttribute('role', 'toolbar')
    this._linkBar.setAttribute('role', 'region')

    this._linkUrl.type = 'text'
    this._linkUrl.inputMode = 'url'
    this._linkUrl.autocomplete = 'off'
    this._linkUrl.id = `${id}-link-url`
    this._linkUrlLabel.htmlFor = this._linkUrl.id
    const urlField = el('div', 'text-editor-link-field')
    urlField.append(this._linkUrlLabel, this._linkUrl)

    this._linkText.type = 'text'
    this._linkText.id = `${id}-link-text`
    this._linkTextLabel.htmlFor = this._linkText.id
    const textField = el('div', 'text-editor-link-field')
    textField.append(this._linkTextLabel, this._linkText)

    this._linkApply.type = 'button'
    this._linkApply.dataset.editorLinkAction = 'apply'
    this._linkRemove.type = 'button'
    this._linkRemove.dataset.editorLinkAction = 'remove'
    this._linkCancel.type = 'button'
    this._linkCancel.dataset.editorLinkAction = 'cancel'
    const linkActions = el('div', 'text-editor-link-actions')
    linkActions.append(this._linkApply, this._linkRemove, this._linkCancel)

    this._linkError.setAttribute('role', 'alert')
    this._linkBar.append(urlField, textField, linkActions, this._linkError)

    this._surface.setAttribute('role', 'textbox')
    this._surface.setAttribute('aria-multiline', 'true')
    this._surface.id = `${id}-surface`

    this._frame.append(this._toolbar, this._linkBar, this._surface)

    this._description.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._description, this._error)
    this._footer.append(this._helper, this._count)

    this._validity.type = 'text'
    this._validity.tabIndex = -1
    this._validity.setAttribute('aria-hidden', 'true')
    this._hidden.type = 'hidden'
    this._status.setAttribute('role', 'status')

    this._root.append(this._label, this._frame, this._footer, this._validity, this._hidden, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const opts = this._options()
    this._state.sync(opts)
    const view = this._state.view

    setData(this._root, 'variant', this.getAttribute('variant') ?? 'bordered')
    setData(this._root, 'disabled', view.disabled ? 'true' : null)
    setData(this._root, 'readonly', view.readOnly ? 'true' : null)
    setData(this._root, 'required', view.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = opts.label ?? ''
    this._label.hidden = !opts.label

    this._toolbar.setAttribute('aria-label', view.labels.toolbar)
    const existingButtons = [...this._toolbar.querySelectorAll<HTMLButtonElement>('[data-editor-feature]')]
    const sameShape = existingButtons.length === view.toolbar.length
      && view.toolbar.every((item, idx) => existingButtons[idx]!.dataset.editorFeature === item.feature)
    if (!sameShape) {
      this._toolbar.replaceChildren(...view.toolbar.map(item => {
        const btn = el('button', 'text-editor-tool')
        btn.type = 'button'
        btn.dataset.editorFeature = item.feature
        return btn
      }))
    }
    const buttons = [...this._toolbar.querySelectorAll<HTMLButtonElement>('[data-editor-feature]')]
    view.toolbar.forEach((item, idx) => {
      const btn = buttons[idx]!
      btn.textContent = item.shortText
      btn.disabled = item.disabled
      setAttr(btn, 'aria-disabled', item.unavailable ? 'true' : null)
      btn.tabIndex = item.tabIndex
      btn.setAttribute('aria-label', item.label)
      setAttr(btn, 'title', item.shortcut ? `${item.label} (${item.shortcut})` : item.label)
      setAttr(btn, 'aria-pressed', item.toggle ? String(item.active) : null)
    })

    this._linkBar.hidden = !view.linkDialog.open
    this._linkBar.setAttribute('aria-label', view.labels.linkPanel)
    this._linkUrlLabel.textContent = view.labels.linkUrl
    this._linkUrl.placeholder = view.labels.linkUrlPlaceholder
    this._linkTextLabel.textContent = view.labels.linkText
    this._linkText.placeholder = view.labels.linkTextPlaceholder
    this._linkApply.textContent = view.labels.linkApply
    this._linkRemove.textContent = view.labels.linkRemove
    this._linkRemove.hidden = !view.linkDialog.editingExisting
    this._linkCancel.textContent = view.labels.linkCancel
    this._linkError.textContent = view.linkDialog.error
    this._linkError.hidden = !view.linkDialog.error
    this._linkError.id = view.linkDialog.errorId
    setAttr(this._linkUrl, 'aria-invalid', view.linkDialog.error ? 'true' : null)
    setAttr(this._linkUrl, 'aria-describedby', view.linkDialog.error ? view.linkDialog.errorId : null)

    this._surface.setAttribute('contenteditable', view.locked ? 'false' : 'true')
    this._surface.tabIndex = view.disabled ? -1 : 0
    this._surface.dataset.placeholder = view.placeholder
    setAttr(this._surface, 'aria-placeholder', view.placeholder || null)
    setAttr(this._surface, 'aria-label', view.surfaceLabel ?? null)
    setAttr(this._surface, 'aria-labelledby', view.surfaceLabelledby ?? null)
    setAttr(this._surface, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._surface, 'aria-readonly', view.readOnly ? 'true' : null)
    setAttr(this._surface, 'aria-disabled', view.disabled ? 'true' : null)
    setAttr(this._surface, 'aria-required', view.required ? 'true' : null)
    setAttr(this._surface, 'aria-invalid', view.error ? 'true' : null)

    this._description.textContent = opts.description ?? ''
    this._description.hidden = !opts.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    this._count.textContent = view.characterSummary

    this._validity.required = view.behavior === 'native' && view.required
    this._validity.disabled = view.disabled
    this._validity.readOnly = view.readOnly
    setAttr(this._hidden, 'name', this.getAttribute('name'))
    this._hidden.disabled = view.disabled
    this._status.textContent = view.status

    syncTextEditor(this._root, view, this._state)
  }
}
