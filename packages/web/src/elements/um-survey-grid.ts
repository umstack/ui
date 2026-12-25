import '@umstack/core/css/survey-grid'
import { accessibilityAttributes, connectSurveyGrid, SurveyGridState, syncSurveyGrid } from '@umstack/core'
import type {
  SurveyGridLabels,
  SurveyGridOptions,
  SurveyQuestion,
  SurveyScaleOption,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'

export type { SurveyGridLabels, SurveyQuestion, SurveyScaleOption }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function parseJson<T>(raw: string | null): T | undefined {
  if (!raw?.trim()) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

/** Survey grid applying one shared scale across many questions, responsive on phones and accessible. */
export class UmSurveyGrid extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'questions', 'scale', 'value', 'default-value', 'name',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-survey-grid-${++UmSurveyGrid._counter}`
  private _state: SurveyGridState | undefined
  private _disconnect: (() => void) | undefined
  private _questionsProp: readonly SurveyQuestion[] | undefined
  private _scaleProp: readonly SurveyScaleOption[] | undefined
  private _defaultProp: Readonly<Record<string, string>> | undefined
  private _labelOverrides: Partial<SurveyGridLabels> | undefined

  private readonly _root = el('fieldset', 'survey-grid')
  private readonly _legend = el('legend', 'survey-grid-label')
  private readonly _desc = el('p', 'survey-grid-description')
  private readonly _table = el('table', 'survey-grid-table')
  private readonly _thead = el('thead', 'survey-grid-head')
  private readonly _tbody = el('tbody', 'survey-grid-body')
  private readonly _error = el('p', 'survey-grid-error')
  private readonly _status = el('p', 'survey-grid-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new SurveyGridState(this._baseId, this._options())
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectSurveyGrid(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
      render: () => this._render(),
    })
  }

  disconnectedCallback() {
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValues(parseJson<Record<string, string>>(next) ?? {})
    this._render()
  }

  get questions(): readonly SurveyQuestion[] {
    return this._questionsProp ?? parseJson<SurveyQuestion[]>(this.getAttribute('questions')) ?? []
  }
  set questions(value: readonly SurveyQuestion[]) {
    this._questionsProp = value
    this._render()
  }

  get scale(): readonly SurveyScaleOption[] {
    return this._scaleProp ?? parseJson<SurveyScaleOption[]>(this.getAttribute('scale')) ?? []
  }
  set scale(value: readonly SurveyScaleOption[]) {
    this._scaleProp = value
    this._render()
  }

  get value(): Record<string, string> {
    return this._state?.values ?? parseJson<Record<string, string>>(this.getAttribute('value')) ?? {}
  }
  set value(values: Readonly<Record<string, string>>) {
    this._state?.setValues(values)
    this._render()
  }

  get defaultValue(): Readonly<Record<string, string>> | undefined {
    return this._defaultProp ?? parseJson<Record<string, string>>(this.getAttribute('default-value'))
  }
  set defaultValue(values: Readonly<Record<string, string>> | undefined) {
    this._defaultProp = values
    this._render()
  }

  get labels(): Partial<SurveyGridLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<SurveyGridLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): SurveyGridOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      questions: this.questions,
      scale: this.scale,
      defaultValue: this.defaultValue ?? parseJson<Record<string, string>>(this.getAttribute('value')),
      name: text('name'),
      labels: this._labelOverrides,
      required: this.hasAttribute('required'),
      disabled: this.hasAttribute('disabled'),
      readOnly: this.hasAttribute('readonly'),
      label: text('label'),
      ariaLabel: text('aria-label'),
      ariaLabelledby: text('aria-labelledby'),
      ariaDescribedby: text('aria-describedby'),
      description: text('description'),
      errorMessage: text('error-message'),
      validationBehavior: text('validation-behavior') as ValidationBehavior | undefined,
    }
  }

  private _build() {
    this._legend.id = `${this._baseId}-label`
    this._desc.id = `${this._baseId}-description`
    this._error.id = `${this._baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._table.append(this._thead, this._tbody)
    this._root.append(this._legend, this._desc, this._table, this._error, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view

    setData(this._root, 'disabled', options.disabled ? 'true' : null)
    setData(this._root, 'readonly', options.readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label
    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description

    const headerRow = document.createElement('tr')
    const qCol = document.createElement('th')
    qCol.scope = 'col'
    qCol.textContent = view.questionColumnLabel
    headerRow.append(qCol)
    for (const opt of view.scale) {
      const th = document.createElement('th')
      th.scope = 'col'
      th.textContent = opt.label
      headerRow.append(th)
    }
    this._thead.replaceChildren(headerRow)

    const existingRows = [...this._tbody.children] as HTMLTableRowElement[]
    const sameShape = existingRows.length === view.rows.length
      && view.rows.every((row, idx) => existingRows[idx]?.dataset.questionRow === row.id
        && existingRows[idx]?.querySelectorAll('.survey-grid-radio').length === row.cells.length)
    if (!sameShape) {
      const fragment = document.createDocumentFragment()
      for (const row of view.rows) {
        const tr = el('tr', 'survey-grid-row')
        tr.dataset.questionRow = row.id
        const th = el('th', 'survey-grid-question')
        th.scope = 'row'
        th.textContent = row.label
        if (row.description) {
          const desc = el('span', 'survey-grid-question-desc')
          desc.textContent = row.description
          th.append(desc)
        }
        tr.append(th)
        for (const cell of row.cells) {
          const td = el('td', 'survey-grid-cell')
          const lbl = el('label', 'survey-grid-choice')
          lbl.htmlFor = cell.id
          const radio = el('input', 'survey-grid-radio')
          radio.type = 'radio'
          radio.id = cell.id
          radio.value = cell.value
          radio.dataset.questionId = cell.questionId
          const mobile = el('span', 'survey-grid-mobile-label')
          mobile.textContent = cell.scaleLabel
          lbl.append(radio, mobile)
          td.append(lbl)
          tr.append(td)
        }
        fragment.append(tr)
      }
      this._tbody.replaceChildren(fragment)
    }

    for (const row of view.rows) {
      for (const cell of row.cells) {
        const radio = this._tbody.querySelector<HTMLInputElement>(`#${CSS.escape(cell.id)}`)
        if (!radio) continue
        radio.name = cell.inputName
        radio.disabled = cell.disabled
        radio.required = view.behavior === 'native' && cell.required
        radio.setAttribute('aria-label', cell.ariaLabel)
      }
    }

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncSurveyGrid(this._root, view)
  }
}
