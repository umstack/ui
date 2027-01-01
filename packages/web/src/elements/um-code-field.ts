import '@umstack/core/css/code-field'
import { accessibilityAttributes, CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { CodeFieldDiagnostic, CodeFieldLabels }

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
  const node = document.createElement(tag)
  node.className = className
  return node
}

/** Problems from markup, for example those that a server found. */
function readDiagnostics(source: string | null): CodeFieldDiagnostic[] {
  let value: unknown
  try { value = JSON.parse(source ?? '[]') } catch { return [] }
  if (!Array.isArray(value)) return []
  return value.filter((item: Partial<CodeFieldDiagnostic> | null): item is CodeFieldDiagnostic =>
    typeof item?.line === 'number' && typeof item.message === 'string')
}

/** Code editor field with synced line numbers, line diagnostics, and jump-to-error support. Emits `um-value-change`. */
export class UmCodeField extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes,
    'value', 'default-value', 'diagnostics', 'language', 'name', 'placeholder', 'rows', 'tab-size', 'indent-with-tab',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-code-field-${++UmCodeField._counter}`
  private _state: CodeFieldState | undefined
  private _disconnect: (() => void) | undefined
  private _diagnostics: readonly CodeFieldDiagnostic[] | undefined
  private _labels: Partial<CodeFieldLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'code-field')
  private readonly _label = el('label', 'code-field-label')
  private readonly _frame = el('div', 'code-field-frame')
  private readonly _body = el('div', 'code-field-body')
  private readonly _gutter = el('div', 'code-field-gutter')
  private readonly _gutterSize = el('span', 'code-field-gutter-size')
  private readonly _lines = el('div', 'code-field-lines')
  private readonly _textarea = el('textarea', 'code-field-textarea')
  private readonly _bar = el('div', 'code-field-bar')
  private readonly _meta = el('div', 'code-field-meta')
  private readonly _language = el('span', 'code-field-language')
  private readonly _summary = el('span', 'code-field-summary')
  private readonly _cursor = el('span', 'code-field-cursor')
  private readonly _diagnosticsList = el('ul', 'code-field-diagnostics')
  private readonly _moreDiagnostics = el('p', 'code-field-diagnostics-more')
  private _shownDiagnostics = ''
  private readonly _helper = el('div', 'code-field-helper')
  private readonly _description = el('p', 'code-field-description')
  private readonly _error = el('p', 'code-field-error')
  private readonly _status = el('p', 'code-field-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new CodeFieldState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectCodeField(this._root, this._state, {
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

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get diagnostics(): readonly CodeFieldDiagnostic[] { return this._diagnostics ?? readDiagnostics(this.getAttribute('diagnostics')) }
  set diagnostics(diagnostics: readonly CodeFieldDiagnostic[] | undefined) {
    this._diagnostics = diagnostics
    this._render()
  }

  get labels(): Partial<CodeFieldLabels> { return this._labels ?? {} }
  set labels(labels: Partial<CodeFieldLabels> | undefined) {
    this._labels = labels
    this._render()
  }

  checkValidity() { return this._textarea.checkValidity() }
  reportValidity() { return this._textarea.reportValidity() }
  override focus(options?: FocusOptions) { this._textarea.focus(options) }

  private _options(): CodeFieldOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const rowsRaw = attr('rows')
    const rows = rowsRaw ? Number.parseInt(rowsRaw, 10) : undefined
    const tabRaw = attr('tab-size')
    const tabSize = tabRaw ? Number.parseInt(tabRaw, 10) : undefined
    return {
      defaultValue: attr('value') ?? attr('default-value') ?? '',
      language: attr('language'),
      diagnostics: this.diagnostics,
      rows: Number.isFinite(rows) ? rows : undefined,
      tabSize: Number.isFinite(tabSize) ? tabSize : undefined,
      indentWithTab: this.hasAttribute('indent-with-tab'),
      placeholder: attr('placeholder'),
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
    this._textarea.setAttribute('spellcheck', 'false')
    this._textarea.setAttribute('autocomplete', 'off')
    this._textarea.setAttribute('autocapitalize', 'off')
    this._textarea.setAttribute('dir', 'ltr')
    this._gutter.setAttribute('aria-hidden', 'true')

    const gutterContent = el('div', 'code-field-gutter-content')
    gutterContent.append(el('div', 'code-field-markers'), this._lines)
    this._gutter.append(this._gutterSize, gutterContent)
    this._summary.id = `${id}-summary`

    this._body.append(this._gutter, this._textarea)
    this._meta.append(this._language, this._summary)
    this._bar.append(this._meta, this._cursor)
    this._diagnosticsList.id = `${id}-diagnostics`
    this._frame.append(this._body, this._bar, this._diagnosticsList, this._moreDiagnostics)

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

    setData(this._root, 'disabled', view.disabled ? 'true' : null)
    setData(this._root, 'required', view.required ? 'true' : null)
    setData(this._root, 'invalid', view.invalid ? 'true' : null)

    this._label.textContent = opts.label ?? ''
    this._label.hidden = !opts.label

    if (this._gutterSize.textContent !== String(view.lineCount)) {
      this._gutterSize.textContent = String(view.lineCount)
      this._lines.textContent = view.lineNumbers
    }

    setAttr(this._textarea, 'name', this.getAttribute('name'))
    this._textarea.rows = view.rows
    this._textarea.placeholder = view.placeholder
    this._textarea.disabled = view.disabled
    this._textarea.readOnly = view.readOnly
    this._textarea.required = view.behavior === 'native' && view.required
    setAttr(this._textarea, 'aria-label', view.textareaLabel ?? null)
    setAttr(this._textarea, 'aria-labelledby', view.textareaLabelledby ?? null)
    setAttr(this._textarea, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._textarea, 'aria-required', view.behavior === 'aria' && view.required ? 'true' : null)
    setAttr(this._textarea, 'aria-invalid', view.invalid ? 'true' : null)

    this._language.textContent = view.language ?? ''
    this._language.hidden = !view.language
    this._summary.textContent = view.diagnosticSummary
    this._cursor.textContent = view.cursorText

    this._diagnosticsList.hidden = view.diagnostics.length === 0
    this._diagnosticsList.setAttribute('aria-label', view.labels.diagnostics)
    // Replacing a button between the press and the release of the mouse would lose the click.
    const shown = JSON.stringify(view.diagnostics)
    if (shown !== this._shownDiagnostics) {
      this._shownDiagnostics = shown
      this._diagnosticsList.replaceChildren(...view.diagnostics.map(diag => {
        const li = document.createElement('li')
        const btn = el('button', 'code-field-diagnostic-button')
        btn.type = 'button'
        btn.dataset.severity = diag.severity
        btn.dataset.codeDiagnostic = String(diag.index)
        btn.setAttribute('aria-label', diag.buttonLabel)

        const badge = el('span', 'code-field-diagnostic-badge')
        badge.textContent = diag.severityText
        const pos = el('span', 'code-field-diagnostic-pos')
        pos.textContent = `${diag.line}:${diag.column}`
        const msg = el('span', 'code-field-diagnostic-message')
        msg.textContent = diag.message
        btn.append(badge, pos, msg)
        li.append(btn)
        return li
      }))
    }
    this._moreDiagnostics.textContent = view.moreDiagnostics
    this._moreDiagnostics.hidden = !view.moreDiagnostics

    this._description.textContent = opts.description ?? ''
    this._description.hidden = !opts.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    this._status.textContent = view.status

    syncCodeField(this._root, view, this._state)
  }
}
