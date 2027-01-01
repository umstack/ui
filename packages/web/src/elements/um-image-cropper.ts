import '@umstack/core/css/image-cropper'
import {
  accessibilityAttributes,
  connectImageCropper,
  ImageCropperState,
  normalizeImageCrop,
  syncImageCropper,
} from '@umstack/core'
import type { ImageCropperLabels, ImageCropperOptions, ImageCropValue, ValidationBehavior } from '@umstack/core'
import { parseJson, setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation, MediaExportOptions, MediaExportResult } from '@umstack/core'

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function actionBtn(action: string) {
  const button = el('button', 'image-cropper-button')
  button.type = 'button'
  button.dataset.action = action
  return button
}

/** Form field for cropping and rotating an image before upload. Emits `um-value-change` with `{ value }`. */
export class UmImageCropper extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'default-value', 'src', 'aspect-ratio', 'max-dimension', 'max-size', 'output-type',
    'accept', 'name', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-image-cropper-${++UmImageCropper._counter}`
  private _state: ImageCropperState | undefined
  /** Set before the element was connected. */
  private _earlyValue: ImageCropValue | null | undefined
  private _defaultValue: ImageCropValue | null | undefined
  private _disconnect: (() => void) | undefined
  private _storedJson: { json: string | null; value: ImageCropValue | null } | undefined
  private _labelOverrides: Partial<ImageCropperLabels> | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'image-cropper')
  private readonly _label = el('label', 'image-cropper-label')
  private readonly _stage = el('div', 'image-cropper-stage')
  private readonly _canvas = el('div', 'image-cropper-canvas')
  private readonly _image = el('img', 'image-cropper-image')
  private readonly _frame = el('div', 'image-cropper-frame')
  private readonly _handle = el('span', 'image-cropper-handle')
  private readonly _empty = el('p', 'image-cropper-empty')
  private readonly _choose = actionBtn('choose')
  private readonly _rotateLeft = actionBtn('rotate-left')
  private readonly _rotateRight = actionBtn('rotate-right')
  private readonly _flip = actionBtn('flip')
  private readonly _reset = actionBtn('reset')
  private readonly _remove = actionBtn('remove')
  private readonly _width = el('input', 'image-cropper-size')
  private readonly _widthText = el('span', '')
  private readonly _widthField = el('label', 'image-cropper-size-field')
  private readonly _height = el('input', 'image-cropper-size')
  private readonly _heightText = el('span', '')
  private readonly _heightField = el('label', 'image-cropper-size-field')
  private readonly _result = el('span', 'image-cropper-result')
  private readonly _file = el('input', 'image-cropper-file')
  private readonly _help = el('p', 'image-cropper-description')
  private readonly _error = el('p', 'image-cropper-error')
  private readonly _status = el('p', 'image-cropper-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new ImageCropperState(this._baseId, this._options())
      if (this._earlyValue !== undefined) this._state.setValue(this._earlyValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectImageCropper(this._root, this._state, {
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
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

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    this._render()
  }

  get value(): ImageCropValue | null { return this._state ? this._state.value : this._earlyValue ?? this._defaultValue ?? this._storedDefault() ?? null }
  set value(value: ImageCropValue | null) {
    if (this._state) this._state.setValue(value)
    else this._earlyValue = value
    this._render()
  }

  /** Value of an untouched field and after a form reset. Set it before the element is connected. */
  get defaultValue(): ImageCropValue | null { return this._defaultValue ?? this._storedDefault() ?? null }
  set defaultValue(value: ImageCropValue | null) {
    this._defaultValue = value
    this._render()
  }

  get labels(): Partial<ImageCropperLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<ImageCropperLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  checkValidity() { return this._file.checkValidity() }
  reportValidity() { return this._file.reportValidity() }
  override focus(options?: FocusOptions) { this._choose.focus(options) }

  /** A stored value as JSON in the `default-value` attribute. */
  private _storedDefault(): ImageCropValue | null {
    const json = this.getAttribute('default-value')
    if (json !== this._storedJson?.json) this._storedJson = { json, value: normalizeImageCrop(parseJson(json)) }
    return this._storedJson?.value ?? null
  }

  private _num(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): ImageCropperOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this._defaultValue ?? this._storedDefault(),
      src: text('src'),
      aspectRatio: this._num('aspect-ratio'),
      maxDimension: this._num('max-dimension'),
      maxSize: this._num('max-size'),
      outputType: text('output-type') as ImageCropperOptions['outputType'],
      accept: text('accept'),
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
    const { _baseId: id, _root: root, _label: label, _file: file } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = file.id = `${id}-file`
    file.type = 'file'

    this._image.alt = ''
    this._image.draggable = false
    this._frame.tabIndex = 0
    this._frame.setAttribute('role', 'application')
    this._handle.setAttribute('aria-hidden', 'true')
    this._frame.append(this._handle)
    this._canvas.dir = 'ltr'
    this._canvas.append(this._image, this._frame)
    this._stage.setAttribute('role', 'group')
    this._stage.append(this._canvas, this._empty)

    for (const [side, slider, text, field] of [
      ['width', this._width, this._widthText, this._widthField],
      ['height', this._height, this._heightText, this._heightField],
    ] as const) {
      slider.type = 'range'
      slider.min = '5'
      slider.max = '100'
      slider.dataset.side = side
      field.htmlFor = slider.id = `${id}-${side}`
      field.append(text, slider)
    }

    const controls = el('div', 'image-cropper-controls')
    controls.append(
      this._choose,
      this._rotateLeft,
      this._rotateRight,
      this._flip,
      this._reset,
      this._remove,
      this._widthField,
      this._heightField,
      this._result,
    )

    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    root.append(label, this._stage, controls, file, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _file: file } = this

    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    this._stage.setAttribute('aria-label', view.labels.stageLabel)
    this._canvas.hidden = !view.hasImage
    // Before `src`, which starts the request.
    setAttr(this._image, 'crossorigin', view.crossOrigin ?? null)
    setAttr(this._image, 'src', view.src || null)

    this._frame.hidden = !view.ready
    this._frame.tabIndex = view.canEdit ? 0 : -1
    this._frame.setAttribute('aria-label', view.labels.cropFrameLabel)
    this._empty.hidden = view.hasImage
    this._empty.textContent = view.labels.empty

    this._choose.textContent = view.hasImage ? view.labels.replaceImage : view.labels.chooseImage
    this._choose.disabled = view.locked
    this._rotateLeft.textContent = view.labels.rotateLeft
    this._rotateRight.textContent = view.labels.rotateRight
    this._flip.textContent = view.labels.flipHorizontal
    setAttr(this._flip, 'aria-pressed', view.flipX ? 'true' : 'false')
    this._reset.textContent = view.labels.resetCrop
    this._remove.textContent = view.labels.removeImage

    for (const btn of [this._rotateLeft, this._rotateRight, this._flip, this._reset, this._remove]) {
      btn.disabled = view.locked
      setAttr(btn, 'aria-disabled', (btn === this._remove ? view.canRemove : view.canEdit) ? null : 'true')
    }

    this._widthText.textContent = view.fixedShape ? view.labels.size : view.labels.width
    this._heightText.textContent = view.labels.height
    this._width.max = String(view.maxWidthPercent)
    this._width.setAttribute('aria-valuetext', `${view.widthPercent}%`)
    this._height.setAttribute('aria-valuetext', `${view.heightPercent}%`)
    this._width.disabled = this._height.disabled = !view.canEdit
    this._heightField.hidden = view.fixedShape
    this._fill(this._result, view.resultText)

    setData(file, 'name', this.getAttribute('name'))
    setAttr(file, 'aria-label', view.groupLabel ?? null)
    setAttr(file, 'aria-labelledby', view.groupLabelledby ?? null)
    file.accept = view.accept
    file.disabled = !!options.disabled
    file.required = view.behavior === 'native' && view.inputRequired
    setAttr(file, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(file, 'aria-describedby', view.describedBy ?? null)
    setAttr(file, 'aria-invalid', view.error ? 'true' : null)

    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncImageCropper(root, view)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
