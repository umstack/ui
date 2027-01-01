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
import { getElementI18n, observeElementI18n } from './um-locale.js'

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
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: Readonly<Record<string, string>> | undefined
  private _questionsProp: readonly SurveyQuestion[] | undefined
  private _scaleProp: readonly SurveyScaleOption[] | undefined
  private _defaultProp: Readonly<Record<string, string>> | undefined
  private _labelOverrides: Partial<SurveyGridLabels> | undefined
  private _stopI18n: (() => void) | undefined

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
      this._initial ??= parseJson<Record<string, string>>(this.getAttribute('value'))
      this._state = new SurveyGridState(this._baseId, this._options())
      if (this._initial) this._state.setValues(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectSurveyGrid(this._root, this._state, {
      onValueChange: value => this._emit('um-value-change', { value }),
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
    return this._state?.values ?? { ...this._initial ?? parseJson<Record<string, string>>(this.getAttribute('value')) }
  }
  set value(values: Readonly<Record<string, string>>) {
    if (this._state) this._state.setValues(values)
    else this._initial = values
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
      defaultValue: this.defaultValue ?? this._initial,
      name: text('name'),
      labels: this._labelOverrides,
      i18n: getElementI18n(this),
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

    const columns = [view.questionColumnLabel, ...view.scale.map(option => option.label)]
    const headers = [...this._thead.querySelectorAll('th')]
    if (headers.length !== columns.length || columns.some((label, index) => headers[index]!.textContent !== label)) {
      const header = document.createElement('tr')
      header.append(...columns.map(label => {
        const th = document.createElement('th')
        th.scope = 'col'
        th.textContent = label
        return th
      }))
      this._thead.replaceChildren(header)
    }

    const radiosOf = (row: Element | undefined) => [...row?.querySelectorAll<HTMLInputElement>('.survey-grid-radio') ?? []]
    const existingRows = [...this._tbody.children] as HTMLTableRowElement[]
    const sameShape = existingRows.length === view.rows.length && view.rows.every((row, index) => {
      const radios = radiosOf(existingRows[index])
      return existingRows[index]!.dataset.questionRow === row.id && radios.length === row.cells.length
        && row.cells.every((cell, position) => radios[position]!.value === cell.value)
    })
    if (!sameShape) {
      this._tbody.replaceChildren(...view.rows.map(row => {
        const tr = el('tr', 'survey-grid-row')
        tr.dataset.questionRow = row.id
        const th = el('th', 'survey-grid-question')
        th.scope = 'row'
        th.append(document.createElement('span'), el('span', 'survey-grid-question-desc'))
        tr.append(th, ...row.cells.map(cell => {
          const td = el('td', 'survey-grid-cell')
          const label = el('label', 'survey-grid-choice')
          const radio = el('input', 'survey-grid-radio')
          radio.type = 'radio'
          radio.value = cell.value
          radio.dataset.questionId = cell.questionId
          label.append(radio, el('span', 'survey-grid-mobile-label'))
          td.append(label)
          return td
        }))
        return tr
      }))
    }

    view.rows.forEach((row, index) => {
      const tr = this._tbody.children[index]!
      const [question, description] = tr.querySelector('.survey-grid-question')!.children as unknown as [HTMLElement, HTMLElement]
      if (question.textContent !== row.label) question.textContent = row.label
      if (description.textContent !== (row.description ?? '')) description.textContent = row.description ?? ''
      description.hidden = !row.description
      const radios = radiosOf(tr)
      row.cells.forEach((cell, position) => {
        const radio = radios[position]!
        const label = radio.parentElement as HTMLLabelElement
        const text = label.querySelector('.survey-grid-mobile-label')!
        label.htmlFor = radio.id = cell.id
        if (text.textContent !== cell.scaleLabel) text.textContent = cell.scaleLabel
        radio.name = cell.inputName
        radio.disabled = cell.disabled
        radio.required = view.behavior === 'native' && cell.required
        radio.setAttribute('aria-label', cell.ariaLabel)
      })
    })

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncSurveyGrid(this._root, view)
  }
}
