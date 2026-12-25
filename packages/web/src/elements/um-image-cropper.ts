import '@umstack/core/css/image-cropper'
import {
  accessibilityAttributes,
  connectImageCropper,
  ImageCropperState,
  syncImageCropper,
} from '@umstack/core'
import type { ImageCropperLabels, ImageCropperOptions, ValidationBehavior } from '@umstack/core'
import { setAttr, setData } from './dom.js'

export { clampCrop, cropImageToBlob, formatImageCropValue, parseImageCropValue } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation } from '@umstack/core'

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
    ...accessibilityAttributes, 'value', 'default-value', 'src', 'aspect-ratio', 'min-zoom', 'max-zoom',
    'accept', 'name', 'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-image-cropper-${++UmImageCropper._counter}`
  private _state: ImageCropperState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<ImageCropperLabels> | undefined

  private readonly _root = el('div', 'image-cropper')
  private readonly _label = el('label', 'image-cropper-label')
  private readonly _stage = el('div', 'image-cropper-stage')
  private readonly _image = el('img', 'image-cropper-image')
  private readonly _frame = el('div', 'image-cropper-frame')
  private readonly _empty = el('p', 'image-cropper-empty')
  private readonly _choose = actionBtn('choose')
  private readonly _rotateLeft = actionBtn('rotate-left')
  private readonly _rotateRight = actionBtn('rotate-right')
  private readonly _flip = actionBtn('flip')
  private readonly _reset = actionBtn('reset')
  private readonly _remove = actionBtn('remove')
  private readonly _zoomLabel = el('label', 'image-cropper-zoom-field')
  private readonly _zoomText = el('span', 'image-cropper-zoom-label')
  private readonly _zoom = el('input', 'image-cropper-zoom')
  private readonly _file = el('input', 'image-cropper-file')
  private readonly _hiddenInput = el('input', 'image-cropper-value')
  private readonly _help = el('p', 'image-cropper-description')
  private readonly _error = el('p', 'image-cropper-error')
  private readonly _status = el('p', 'image-cropper-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new ImageCropperState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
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
  }

  disconnectedCallback() {
    this._disconnect?.()
    this._disconnect = undefined
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(next ?? '')
    else if (name === 'src' && next) this._state.loadImage(next)
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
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

  private _num(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): ImageCropperOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      src: text('src'),
      aspectRatio: this._num('aspect-ratio'),
      minZoom: this._num('min-zoom'),
      maxZoom: this._num('max-zoom'),
      accept: text('accept'),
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
    const { _baseId: id, _root: root, _label: label, _file: file, _zoom: zoom } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = file.id = `${id}-file`
    file.type = 'file'

    this._image.alt = ''
    this._image.draggable = false
    this._frame.tabIndex = 0
    this._frame.setAttribute('role', 'application')
    this._stage.append(this._image, this._frame, this._empty)

    zoom.type = 'range'
    zoom.step = '0.05'
    zoom.id = `${id}-zoom`
    this._zoomLabel.htmlFor = zoom.id
    this._zoomLabel.append(this._zoomText, zoom)

    const controls = el('div', 'image-cropper-controls')
    controls.append(
      this._choose,
      this._rotateLeft,
      this._rotateRight,
      this._flip,
      this._reset,
      this._remove,
      this._zoomLabel,
    )

    this._hiddenInput.type = 'hidden'
    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')
    root.append(label, this._stage, controls, file, this._hiddenInput, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _file: file, _hiddenInput: hiddenInput, _zoom: zoom } = this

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
    this._image.hidden = !view.hasImage
    if (view.hasImage && this._image.getAttribute('src') !== view.src) this._image.src = view.src
    else if (!view.hasImage) this._image.removeAttribute('src')

    this._frame.hidden = !view.hasImage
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
      setAttr(btn, 'aria-disabled', view.canEdit ? null : 'true')
    }

    this._zoomText.textContent = `${view.labels.zoom} ${view.zoomPercent}%`
    zoom.min = String(view.minZoom)
    zoom.max = String(view.maxZoom)
    zoom.disabled = !view.canEdit
    zoom.setAttribute('aria-label', view.labels.zoom)

    file.accept = view.accept
    file.disabled = !!options.disabled
    file.required = view.behavior === 'native' && view.inputRequired
    setAttr(file, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(file, 'aria-describedby', view.describedBy ?? null)
    setAttr(file, 'aria-invalid', view.error ? 'true' : null)

    setAttr(hiddenInput, 'name', this.getAttribute('name'))
    hiddenInput.disabled = !!options.disabled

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
