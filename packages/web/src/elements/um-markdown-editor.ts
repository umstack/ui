import '@umstack/core/css/markdown-editor'
import { accessibilityAttributes, connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { MarkdownEditorLabels, MarkdownEditorMode }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** Markdown editor with formatting toolbar and XSS-safe live preview. Emits `um-value-change` and `um-mode-change`. */
export class UmMarkdownEditor extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes,
    'value', 'default-value', 'mode', 'default-mode', 'name', 'placeholder', 'rows', 'max-length',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-markdown-editor-${++UmMarkdownEditor._counter}`
  private _state: MarkdownEditorState | undefined
  private _disconnect: (() => void) | undefined
  private _labels: Partial<MarkdownEditorLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'markdown-editor')
  private readonly _label = el('label', 'markdown-editor-label')
  private readonly _frame = el('div', 'markdown-editor-frame')
  private readonly _header = el('div', 'markdown-editor-header')
  private readonly _toolbar = el('div', 'markdown-editor-toolbar')
  private readonly _modes = el('div', 'markdown-editor-modes')
  private readonly _panes = el('div', 'markdown-editor-panes')
  private readonly _writePane = el('div', 'markdown-editor-pane markdown-editor-write-pane')
  private readonly _textarea = el('textarea', 'markdown-editor-textarea')
  private readonly _previewPane = el('div', 'markdown-editor-pane markdown-editor-preview-pane')
  private readonly _previewContent = el('div', 'markdown-editor-preview-content')
  private readonly _helper = el('div', 'markdown-editor-helper')
  private readonly _description = el('p', 'markdown-editor-description')
  private readonly _error = el('p', 'markdown-editor-error')
  private readonly _status = el('p', 'markdown-editor-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new MarkdownEditorState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectMarkdownEditor(this._root, this._state, {
      onValueChange: value => this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true })),
      onModeChange: mode => this.dispatchEvent(new CustomEvent('um-mode-change', { detail: { mode }, bubbles: true, composed: true })),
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
    if (name === 'mode' && (next === 'write' || next === 'preview' || next === 'split')) this._state.setMode(next)
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get mode(): MarkdownEditorMode { return this._state?.mode ?? (this.getAttribute('mode') as MarkdownEditorMode) ?? 'split' }
  set mode(mode: MarkdownEditorMode) {
    this._state?.setMode(mode)
    this.setAttribute('mode', mode)
    this._render()
  }

  get labels(): Partial<MarkdownEditorLabels> { return this._labels ?? {} }
  set labels(labels: Partial<MarkdownEditorLabels> | undefined) {
    this._labels = labels
    this._render()
  }

  checkValidity() { return this._textarea.checkValidity() }
  reportValidity() { return this._textarea.reportValidity() }
  override focus(options?: FocusOptions) { this._textarea.focus(options) }

  private _options(): MarkdownEditorOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const rowsRaw = attr('rows')
    const rows = rowsRaw ? Number.parseInt(rowsRaw, 10) : undefined
    const maxRaw = attr('max-length')
    const maxLength = maxRaw ? Number.parseInt(maxRaw, 10) : undefined
    return {
      defaultValue: attr('value') ?? attr('default-value') ?? '',
      defaultMode: (attr('mode') ?? attr('default-mode')) as MarkdownEditorMode | undefined,
      placeholder: attr('placeholder'),
      rows: Number.isFinite(rows) ? rows : undefined,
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
    this._textarea.id = `${id}-textarea`
    this._label.htmlFor = this._textarea.id
    this._toolbar.setAttribute('role', 'toolbar')
    this._modes.setAttribute('role', 'group')
    this._previewPane.setAttribute('role', 'region')

    this._header.append(this._toolbar, this._modes)
    this._writePane.append(this._textarea)
    this._previewPane.append(this._previewContent)
    this._panes.append(this._writePane, this._previewPane)
    this._frame.append(this._header, this._panes)

    this._description.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._helper.append(this._description, this._error)
    this._status.setAttribute('role', 'status')

    this._root.append(this._label, this._frame, this._helper, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const opts = this._options()
    this._state.sync(opts)
    const view = this._state.view

    setData(this._root, 'mode', view.mode)
    setData(this._root, 'disabled', view.disabled ? 'true' : null)
    setData(this._root, 'required', view.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = opts.label ?? ''
    this._label.hidden = !opts.label

    this._toolbar.setAttribute('aria-label', view.labels.toolbar)
    if (this._toolbar.children.length !== view.tools.length) {
      this._toolbar.replaceChildren(...view.tools.map(tool => {
        const btn = el('button', 'markdown-editor-tool')
        btn.type = 'button'
        btn.dataset.markdownAction = tool.action
        return btn
      }))
    }
    view.tools.forEach((tool, idx) => {
      const btn = this._toolbar.children[idx] as HTMLButtonElement
      btn.textContent = tool.shortText
      btn.disabled = tool.disabled
      btn.tabIndex = tool.tabIndex
      btn.setAttribute('aria-label', tool.label)
      setAttr(btn, 'title', tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label)
    })

    this._modes.setAttribute('aria-label', view.labels.modeGroup)
    if (this._modes.children.length !== view.modes.length) {
      this._modes.replaceChildren(...view.modes.map(item => {
        const btn = el('button', 'markdown-editor-mode')
        btn.type = 'button'
        btn.dataset.markdownMode = item.mode
        return btn
      }))
    }
    view.modes.forEach((item, idx) => {
      const btn = this._modes.children[idx] as HTMLButtonElement
      btn.textContent = item.label
      btn.disabled = view.disabled
      btn.setAttribute('aria-pressed', String(item.active))
    })

    this._writePane.hidden = !view.showWrite
    this._previewPane.hidden = !view.showPreview
    this._previewPane.setAttribute('aria-label', view.labels.previewRegion)

    setAttr(this._textarea, 'name', this.getAttribute('name'))
    this._textarea.rows = view.rows
    this._textarea.placeholder = view.placeholder
    this._textarea.disabled = view.disabled
    this._textarea.readOnly = view.readOnly
    this._textarea.required = view.behavior === 'native' && view.required
    if (view.maxLength !== undefined) this._textarea.maxLength = view.maxLength
    else this._textarea.removeAttribute('maxlength')
    setAttr(this._textarea, 'aria-label', view.textareaLabel ?? null)
    setAttr(this._textarea, 'aria-labelledby', view.textareaLabelledby ?? null)
    setAttr(this._textarea, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._textarea, 'aria-required', view.behavior === 'aria' && view.required ? 'true' : null)
    setAttr(this._textarea, 'aria-invalid', view.error ? 'true' : null)

    this._description.textContent = opts.description ?? ''
    this._description.hidden = !opts.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    this._status.textContent = view.status

    syncMarkdownEditor(this._root, view, this._state)
  }
}
