import '@umstack/core/css/choice-cards'
import { accessibilityAttributes, ChoiceCardsState, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type {
  ChoiceCardOption,
  ChoiceCardsLabels,
  ChoiceCardsMode,
  ChoiceCardsOptions,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode }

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

/** Radio and checkbox choice cards with pictures and text. */
export class UmChoiceCards extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'options', 'selection-mode', 'value', 'default-value', 'name',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-choice-cards-${++UmChoiceCards._counter}`
  private _state: ChoiceCardsState | undefined
  private _disconnect: (() => void) | undefined
  /** The value from before the element entered the page. A reset returns to it unless there is a default. */
  private _initial: readonly string[] | undefined
  private _optionsProp: readonly ChoiceCardOption[] | undefined
  private _defaultProp: readonly string[] | undefined
  private _labelOverrides: Partial<ChoiceCardsLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'choice-cards')
  private readonly _legend = el('legend', 'choice-cards-label')
  private readonly _desc = el('p', 'choice-cards-description')
  private readonly _grid = el('div', 'choice-cards-grid')
  private readonly _error = el('p', 'choice-cards-error')
  private readonly _status = el('p', 'choice-cards-status')

  connectedCallback() {
    if (!this._state) {
      this._initial ??= parseJson<string[]>(this.getAttribute('value'))
      this._state = new ChoiceCardsState(this._baseId, this._options())
      if (this._initial) this._state.setValues(this._initial)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectChoiceCards(this._root, this._state, {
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

  get options(): readonly ChoiceCardOption[] {
    return this._optionsProp ?? parseJson<ChoiceCardOption[]>(this.getAttribute('options')) ?? []
  }
  set options(value: readonly ChoiceCardOption[]) {
    this._optionsProp = value
    this._render()
  }

  get value(): string[] { return this._state?.values ?? [...this._initial ?? parseJson<string[]>(this.getAttribute('value')) ?? []] }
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

  get labels(): Partial<ChoiceCardsLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<ChoiceCardsLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): ChoiceCardsOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      options: this.options,
      selectionMode: (text('selection-mode') as ChoiceCardsMode | undefined) ?? 'single',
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
    this._root.append(this._legend, this._desc, this._grid, this._error, this._status)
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

    const existing = [...this._grid.children] as HTMLLabelElement[]
    const sameShape = existing.length === view.items.length
      && view.items.every((item, idx) => {
        const inp = existing[idx]?.querySelector<HTMLInputElement>('.choice-card-input')
        return inp?.value === item.value && inp?.type === item.inputType
      })
    if (!sameShape) {
      this._grid.replaceChildren(...view.items.map(item => {
        const card = el('label', 'choice-card')
        const input = el('input', 'choice-card-input')
        input.type = item.inputType
        input.value = item.value
        const heading = el('div', 'choice-card-heading')
        heading.append(el('span', 'choice-card-title'))
        const top = el('div', 'choice-card-top')
        top.append(heading, input)
        const body = el('div', 'choice-card-body')
        body.append(top)
        card.append(body)
        return card
      }))
    }

    view.items.forEach((item, idx) => {
      const card = this._grid.children[idx] as HTMLLabelElement | undefined
      const input = card?.querySelector<HTMLInputElement>('.choice-card-input')
      if (!card || !input) return
      card.htmlFor = input.id = item.id
      const text = (name: string, parent: string, value: string | undefined) => {
        let node = card.querySelector(`.choice-card-${name}`)
        if (!value) return node?.remove()
        if (!node) card.querySelector(`.choice-card-${parent}`)!.append(node = el('span', `choice-card-${name}`))
        if (node.textContent !== value) node.textContent = value
      }
      text('title', 'heading', item.title)
      text('badge', 'heading', item.badge)
      text('description', 'body', item.description)
      let image = card.querySelector<HTMLImageElement>('.choice-card-media')
      if (!item.imageSrc) {
        image?.remove()
      } else {
        if (!image) card.prepend(image = el('img', 'choice-card-media'))
        setAttr(image, 'src', item.imageSrc)
        image.alt = item.imageAlt
      }
      setData(card, 'checked', item.checked ? 'true' : null)
      setData(card, 'disabled', item.disabled ? 'true' : null)
      input.name = item.inputName
      input.disabled = item.disabled
      input.required = view.required && !item.disabled
    })

    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncChoiceCards(this._root, view)
  }
}
