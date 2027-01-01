import '@umstack/core/css/cascading-select'
import { accessibilityAttributes, CascadingSelectState, connectCascadingSelect, syncCascadingSelect } from '@umstack/core'
import type {
  CascadingSelectLabels,
  CascadingSelectLevel,
  CascadingSelectLevelView,
  CascadingSelectOptions,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { CascadingSelectLabels, CascadingSelectLevel }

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

/** Multi-level cascading select with async loading, retry, and stale-response cancellation. */
export class UmCascadingSelect extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'name', 'levels', 'value', 'default-value', 'label',
    'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-cascading-select-${++UmCascadingSelect._counter}`
  private _state: CascadingSelectState | undefined
  private _disconnect: (() => void) | undefined
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: readonly string[] | undefined
  private _levelsProp: readonly CascadingSelectLevel[] | undefined
  private _defaultProp: readonly string[] | undefined
  private _loadLevelFn: CascadingSelectOptions['loadLevel']
  private _labelOverrides: Partial<CascadingSelectLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'cascading-select')
  private readonly _legend = el('legend', 'cascading-select-label')
  private readonly _desc = el('p', 'cascading-select-description')
  private readonly _levelsEl = el('div', 'cascading-select-levels')
  private readonly _error = el('p', 'cascading-select-error')
  private readonly _status = el('p', 'cascading-select-status')

  connectedCallback() {
    if (!this._state) {
      this._initial ??= parseJson<string[]>(this.getAttribute('value'))
      this._state = new CascadingSelectState(this._baseId, this._options())
      if (this._initial) this._state.setValues(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectCascadingSelect(this._root, this._state, {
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
    if (name === 'value') this._state.setValues(parseJson<string[]>(next) ?? [])
    this._render()
  }

  get levels(): readonly CascadingSelectLevel[] {
    return this._levelsProp ?? parseJson<CascadingSelectLevel[]>(this.getAttribute('levels')) ?? []
  }
  set levels(value: readonly CascadingSelectLevel[]) {
    this._levelsProp = value
    this._render()
  }

  get value(): string[] {
    return this._state?.values ?? [...this._initial ?? parseJson<string[]>(this.getAttribute('value')) ?? []]
  }
  set value(values: readonly string[]) {
    if (this._state) this._state.setValues(values)
    else this._initial = values
    this._render()
  }

  get defaultValue(): readonly string[] | undefined {
    return this._defaultProp ?? parseJson<string[]>(this.getAttribute('default-value'))
  }
  set defaultValue(values: readonly string[] | undefined) {
    this._defaultProp = values
    this._render()
  }

  get loadLevel(): CascadingSelectOptions['loadLevel'] { return this._loadLevelFn }
  set loadLevel(fn: CascadingSelectOptions['loadLevel']) {
    this._loadLevelFn = fn
    this._render()
  }

  get labels(): Partial<CascadingSelectLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<CascadingSelectLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): CascadingSelectOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      levels: this.levels,
      defaultValue: this.defaultValue ?? this._initial,
      name: text('name'),
      loadLevel: this._loadLevelFn,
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
    this._root.append(this._legend, this._desc, this._levelsEl, this._error, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const readOnly = !!options.readOnly

    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'readonly', readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label
    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description

    this._renderLevels(view.levels, readOnly, disabled, view.behavior)

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    syncCascadingSelect(this._root, view)
  }

  private _renderLevels(
    levels: CascadingSelectLevelView[],
    readOnly: boolean,
    disabled: boolean,
    behavior: ValidationBehavior,
  ) {
    while (this._levelsEl.children.length > levels.length) {
      this._levelsEl.lastElementChild?.remove()
    }
    levels.forEach((level, index) => {
      let wrap = this._levelsEl.children[index] as HTMLElement | undefined
      if (!wrap) {
        wrap = el('div', 'cascading-select-level')
        const lbl = el('label', 'cascading-select-level-label')
        const select = el('select', 'cascading-select-control')
        const hidden = el('input', 'cascading-select-hidden')
        hidden.type = 'hidden'
        wrap.append(lbl, select, hidden)
        this._levelsEl.append(wrap)
      }
      setData(wrap, 'status', level.status)
      const lbl = wrap.querySelector<HTMLLabelElement>('.cascading-select-level-label')!
      const select = wrap.querySelector<HTMLSelectElement>('.cascading-select-control')!
      const hidden = wrap.querySelector<HTMLInputElement>('.cascading-select-hidden')!

      lbl.htmlFor = select.id = level.selectId
      lbl.textContent = level.label
      select.dataset.levelIndex = String(level.index)
      setAttr(select, 'name', level.hiddenValue === undefined ? level.name ?? null : null)
      select.disabled = level.selectDisabled
      select.required = behavior === 'native' && level.required
      setAttr(select, 'aria-required', behavior === 'aria' && level.required ? 'true' : null)
      setAttr(select, 'aria-busy', level.busy ? 'true' : null)
      setAttr(select, 'aria-invalid', level.error ? 'true' : null)

      const desired = [{ value: '', label: level.placeholder, disabled: false }, ...level.options]
      const opts = [...select.options]
      const same = opts.length === desired.length
        && desired.every((item, idx) => opts[idx]!.value === item.value && opts[idx]!.text === item.label && opts[idx]!.disabled === !!item.disabled)
      if (!same) {
        select.replaceChildren(...desired.map(item => {
          const opt = new Option(item.label, item.value)
          opt.disabled = !!item.disabled
          return opt
        }))
      }
      if (select.value !== level.value) select.value = level.value

      let errBox = wrap.querySelector<HTMLElement>('.cascading-select-level-error')
      if (level.error) {
        if (!errBox) {
          errBox = el('div', 'cascading-select-level-error')
          const errText = el('span', 'cascading-select-level-error-text')
          const retryBtn = el('button', 'cascading-select-retry')
          retryBtn.type = 'button'
          errBox.append(errText, retryBtn)
          wrap.insertBefore(errBox, hidden)
        }
        errBox.querySelector<HTMLElement>('.cascading-select-level-error-text')!.textContent = level.error
        const retryBtn = errBox.querySelector<HTMLButtonElement>('.cascading-select-retry')!
        retryBtn.dataset.cascadeRetry = String(level.index)
        retryBtn.textContent = level.retryLabel
        retryBtn.disabled = disabled || readOnly
      } else if (errBox) {
        errBox.remove()
      }

      let empty = wrap.querySelector<HTMLElement>('.cascading-select-empty')
      if (!level.emptyText) empty?.remove()
      else {
        if (!empty) {
          empty = el('span', 'cascading-select-empty')
          wrap.insertBefore(empty, hidden)
        }
        empty.textContent = level.emptyText
      }

      hidden.disabled = level.hiddenValue === undefined
      setAttr(hidden, 'name', level.hiddenValue === undefined ? null : level.name ?? null)
      hidden.value = level.hiddenValue ?? ''
    })
  }
}
