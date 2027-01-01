import '@umstack/core/css/tag-input'
import { accessibilityAttributes, connectTagInput, createSvgIcon, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type {
  TagInputLabels,
  TagInputOptions,
  TagInputRejection,
  TagInputType,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { TagInputLabels, TagInputRejection, TagInputType }

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function parseList(raw: string | null): string[] | undefined {
  if (raw === null) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return parsed.map(String)
    } catch {
      // Fall through to comma splitting
    }
  }
  return trimmed.split(/[,\n;]+/).map(item => item.trim()).filter(Boolean)
}

/** Multi-value tag input with paste splitting, validation, keyboard removal, and form submission. */
export class UmTagInput extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'type', 'separators', 'case-sensitive', 'max-tags',
    'add-on-blur', 'name', 'placeholder', 'label', 'description', 'error-message', 'required', 'disabled',
    'readonly', 'variant', 'color', 'size', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-tag-input-${++UmTagInput._counter}`
  private _state: TagInputState | undefined
  private _initialValues: string[] = []
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<TagInputLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _validateFn: TagInputOptions['validate']
  private _normalizeFn: TagInputOptions['normalize']

  private readonly _root = el('div', 'tag-input')
  private readonly _label = el('label', 'tag-input-label')
  private readonly _box = el('div', 'tag-input-box')
  private readonly _list = el('ul', 'tag-input-list')
  private readonly _input = el('input', 'tag-input-input')
  private readonly _helper = el('div', 'tag-input-helper')
  private readonly _help = el('p', 'tag-input-description')
  private readonly _error = el('p', 'tag-input-error')
  private readonly _status = el('p', 'tag-input-status')
  private readonly _valuesHost = el('span', 'tag-input-values')

  connectedCallback() {
    if (!this._state) {
      this._initialValues = parseList(this.getAttribute('value') ?? this.getAttribute('default-value')) ?? []
      this._state = new TagInputState(this._baseId, this._options())
      if (this.hasAttribute('value')) this._state.setValues(this._initialValues)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectTagInput(this._root, this._state, {
      name: () => this.getAttribute('name') ?? undefined,
      disabled: () => this.hasAttribute('disabled'),
      onValueChange: value => this._emit('um-value-change', { value }),
      onReject: rejected => this._emit('um-reject', { rejected }),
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
    if (name === 'value') this._state.setValues(parseList(next) ?? [])
    this._render()
  }

  get value(): string[] {
    return this._state?.values ?? parseList(this.getAttribute('value') ?? this.getAttribute('default-value')) ?? []
  }
  set value(values: readonly string[]) {
    this._state?.setValues(values)
    this.setAttribute('value', JSON.stringify(values))
    this._render()
  }

  get labels(): Partial<TagInputLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<TagInputLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get validate(): TagInputOptions['validate'] { return this._validateFn }
  set validate(fn: TagInputOptions['validate']) {
    this._validateFn = fn
    this._render()
  }

  get normalizeTag(): TagInputOptions['normalize'] { return this._normalizeFn }
  set normalizeTag(fn: TagInputOptions['normalize']) {
    this._normalizeFn = fn
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _emit(name: string, detail: object) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private _options(): TagInputOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const maxRaw = text('max-tags')
    const maxTags = maxRaw !== undefined && maxRaw !== '' ? Number(maxRaw) : undefined
    const sepRaw = text('separators')
    const separators = sepRaw ? sepRaw.split(/\s+/).filter(Boolean) : undefined
    return {
      defaultValue: parseList(this.getAttribute('default-value')) ?? this._initialValues,
      type: (text('type') as TagInputType | undefined) ?? 'text',
      validate: this._validateFn,
      normalize: this._normalizeFn,
      separators,
      caseSensitive: this.hasAttribute('case-sensitive'),
      maxTags: maxTags !== undefined && Number.isFinite(maxTags) ? maxTags : undefined,
      addOnBlur: this.getAttribute('add-on-blur') !== 'false',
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
    const baseId = this._baseId
    this._label.htmlFor = this._input.id = `${baseId}-input`
    this._input.type = 'text'
    this._input.autocomplete = 'off'
    this._help.id = `${baseId}-description`
    this._error.id = `${baseId}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    this._valuesHost.hidden = true
    this._box.append(this._list, this._input)
    this._helper.append(this._help, this._error)
    this._root.append(this._label, this._box, this._helper, this._status, this._valuesHost)
    this.replaceChildren(this._root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const disabled = !!options.disabled
    const readOnly = !!options.readOnly

    setData(this._root, 'variant', this.getAttribute('variant') || 'flat')
    setData(this._root, 'color', this.getAttribute('color') || 'default')
    setData(this._root, 'size', this.getAttribute('size') || 'md')
    setData(this._root, 'radius', this.getAttribute('radius'))
    setData(this._root, 'disabled', disabled ? 'true' : null)
    setData(this._root, 'readonly', readOnly ? 'true' : null)
    setData(this._root, 'required', options.required ? 'true' : null)
    setData(this._root, 'invalid', view.error ? 'true' : null)

    this._label.textContent = options.label ?? ''
    this._label.hidden = !options.label

    setAttr(this._list, 'aria-label', view.listLabel)
    this._renderTags(view.tags, disabled, readOnly)

    setAttr(this._input, 'placeholder', this.getAttribute('placeholder'))
    this._input.disabled = disabled
    this._input.readOnly = readOnly
    this._input.required = view.behavior === 'native' && !!options.required && view.values.length === 0
    setAttr(this._input, 'aria-required', view.behavior === 'aria' && options.required ? 'true' : null)
    setAttr(this._input, 'aria-label', view.inputLabel ?? null)
    setAttr(this._input, 'aria-labelledby', options.ariaLabelledby ?? null)
    setAttr(this._input, 'aria-describedby', view.describedBy ?? null)
    setAttr(this._input, 'aria-invalid', view.error ? 'true' : null)

    this._help.textContent = options.description ?? ''
    this._help.hidden = !options.description
    this._error.textContent = view.error
    this._error.hidden = !view.error
    if (this._status.textContent !== view.status) this._status.textContent = view.status

    syncTagInput(this._root, view, this.getAttribute('name') ?? undefined, disabled)
  }

  private _renderTags(tags: { value: string; index: number; removeLabel: string }[], disabled: boolean, readOnly: boolean) {
    const current = [...this._list.children] as HTMLLIElement[]
    const same = current.length === tags.length
      && current.every((li, idx) => {
        const text = li.querySelector('.tag-input-tag-text')?.textContent
        const btn = li.querySelector<HTMLButtonElement>('.tag-input-remove')
        return text === tags[idx]!.value && !!btn === !readOnly && (!btn || (btn.disabled === disabled && btn.getAttribute('aria-label') === tags[idx]!.removeLabel))
      })
    if (same) return

    const fragment = document.createDocumentFragment()
    for (const tag of tags) {
      const li = el('li', 'tag-input-tag')
      const span = el('span', 'tag-input-tag-text')
      span.textContent = tag.value
      li.append(span)
      if (!readOnly) {
        const btn = el('button', 'tag-input-remove')
        btn.type = 'button'
        btn.dataset.tagIndex = String(tag.index)
        btn.setAttribute('aria-label', tag.removeLabel)
        btn.disabled = disabled
        btn.append(createSvgIcon({
          className: 'tag-input-remove-icon',
          viewBox: '0 0 24 24',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          children: [{ tag: 'path', attrs: { d: xIcon } }],
        }))
        li.append(btn)
      }
      fragment.append(li)
    }
    this._list.replaceChildren(fragment)
  }
}
