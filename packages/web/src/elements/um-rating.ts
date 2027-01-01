import '@umstack/core/css/rating'
import { accessibilityAttributes, connectRating, RatingState, syncRating } from '@umstack/core'
import type { RatingLabels, RatingOptions, RatingVariant, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { RatingLabels, RatingVariant }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

const STAR_PATH = 'M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z'

/** Star and number rating built on native radio buttons. */
export class UmRating extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'max', 'variant', 'allow-clear', 'name',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-rating-${++UmRating._counter}`
  private _state: RatingState | undefined
  private _initialValue: number | null = null
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<RatingLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('fieldset', 'rating')
  private readonly _legend = el('legend', 'rating-label')
  private readonly _row = el('div', 'rating-row')
  private readonly _items = el('div', 'rating-items')
  private readonly _clearBtn = el('button', 'rating-clear')
  private readonly _desc = el('p', 'rating-description')
  private readonly _error = el('p', 'rating-error')
  private readonly _status = el('p', 'rating-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this._number('value') ?? null
      this._state = new RatingState(this._baseId, this._options())
      if (this._initialValue !== null) this._state.setValue(this._initialValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectRating(this._root, this._state, {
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
    if (name === 'value') {
      const parsed = next !== null && next !== '' ? Number(next) : null
      this._state.setValue(parsed)
    }
    this._render()
  }

  get value(): number | null { return this._state ? this._state.value : this._number('value') ?? null }
  set value(val: number | null) {
    this._state?.setValue(val)
    if (val === null) this.removeAttribute('value')
    else this.setAttribute('value', String(val))
    this._render()
  }

  get labels(): Partial<RatingLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<RatingLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _number(name: string): number | undefined {
    const raw = this.getAttribute(name)
    const parsed = raw ? Number(raw) : undefined
    return parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): RatingOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this._number('default-value') ?? this._initialValue,
      max: this._number('max'),
      variant: (text('variant') as RatingVariant | undefined) ?? 'star',
      allowClear: this.hasAttribute('allow-clear'),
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
    this._clearBtn.type = 'button'
    this._row.append(this._items, this._clearBtn)
    this._root.append(this._legend, this._row, this._desc, this._error, this._status)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled

    setData(this._root, 'variant', view.variant)
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'readonly', options.readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)
    setAttr(this._root, 'aria-label', view.groupLabel ?? null)
    setAttr(this._root, 'aria-labelledby', view.groupLabelledby ?? null)
    setAttr(this._root, 'aria-describedby', view.describedBy ?? null)

    this._legend.textContent = options.label ?? ''
    this._legend.hidden = !options.label

    const existing = [...this._items.children] as HTMLLabelElement[]
    const sameShape = existing.length === view.items.length
      && this._items.dataset.variant === view.variant
    if (!sameShape) {
      this._items.dataset.variant = view.variant
      const fragment = document.createDocumentFragment()
      for (const item of view.items) {
        const lbl = el('label', 'rating-item')
        lbl.htmlFor = item.id
        const radio = el('input', 'rating-input')
        radio.type = 'radio'
        radio.id = item.id
        radio.value = String(item.value)
        lbl.append(radio)
        if (view.variant === 'star') {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.setAttribute('class', 'rating-star-icon')
          svg.setAttribute('viewBox', '0 0 24 24')
          svg.setAttribute('aria-hidden', 'true')
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('d', STAR_PATH)
          path.setAttribute('stroke', 'currentColor')
          path.setAttribute('stroke-width', '1.75')
          svg.append(path)
          lbl.append(svg)
        } else {
          const num = el('span', 'rating-number')
          num.setAttribute('aria-hidden', 'true')
          num.textContent = String(item.value)
          lbl.append(num)
        }
        fragment.append(lbl)
      }
      this._items.replaceChildren(fragment)
    }

    view.items.forEach((item, idx) => {
      const lbl = this._items.children[idx] as HTMLLabelElement | undefined
      const radio = lbl?.querySelector<HTMLInputElement>('.rating-input')
      if (!lbl || !radio) return
      setData(lbl, 'checked', item.checked ? 'true' : null)
      setData(lbl, 'filled', item.filled ? 'true' : null)
      radio.name = view.inputName
      radio.disabled = disabled
      radio.required = view.required
      radio.setAttribute('aria-label', item.label)
      const path = lbl.querySelector('path')
      if (path) path.setAttribute('fill', item.filled ? 'currentColor' : 'none')
    })

    this._clearBtn.textContent = view.clearLabel
    this._clearBtn.hidden = !view.canClear
    this._clearBtn.disabled = disabled

    this._desc.textContent = options.description ?? ''
    this._desc.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncRating(this._root, view)
  }
}
