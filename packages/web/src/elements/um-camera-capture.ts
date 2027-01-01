import '@umstack/core/css/camera-capture'
import {
  accessibilityAttributes,
  CameraCaptureState,
  connectCameraCapture,
  syncCameraCapture,
} from '@umstack/core'
import type {
  CameraCaptureLabels,
  CameraCaptureOptions,
  CameraFacingMode,
  MediaDeviceProvider,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode } from '@umstack/core'

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function actionBtn(action: string) {
  const button = el('button', 'camera-capture-button')
  button.type = 'button'
  button.dataset.action = action
  return button
}

/** Form field for taking a photo with the camera or uploading an image. Emits `um-value-change` with `{ value }`. */
export class UmCameraCapture extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'src', 'facing-mode', 'accept', 'max-size', 'max-dimension', 'name',
    'label', 'description', 'error-message', 'required', 'disabled', 'readonly',
    'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-camera-capture-${++UmCameraCapture._counter}`
  private _state: CameraCaptureState | undefined
  /** Set before the element was connected. */
  private _earlyValue: File | null | undefined
  private _defaultValue: File | null | undefined
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<CameraCaptureLabels> | undefined
  private _mediaProvider: MediaDeviceProvider | undefined
  private _stopI18n: (() => void) | undefined
  private _captureFrame: CameraCaptureOptions['captureFrame']

  private readonly _root = el('div', 'camera-capture')
  private readonly _label = el('label', 'camera-capture-label')
  private readonly _stage = el('div', 'camera-capture-stage')
  private readonly _video = el('video', 'camera-capture-video')
  private readonly _preview = el('img', 'camera-capture-preview')
  private readonly _empty = el('p', 'camera-capture-empty')
  private readonly _open = actionBtn('open')
  private readonly _snap = actionBtn('snap')
  private readonly _switch = actionBtn('switch')
  private readonly _close = actionBtn('close')
  private readonly _retake = actionBtn('retake')
  private readonly _upload = actionBtn('upload')
  private readonly _remove = actionBtn('remove')
  private readonly _file = el('input', 'camera-capture-file')
  private readonly _deviceError = el('p', 'camera-capture-device-error')
  private readonly _help = el('p', 'camera-capture-description')
  private readonly _error = el('p', 'camera-capture-error')
  private readonly _status = el('p', 'camera-capture-status')

  connectedCallback() {
    if (!this._state) {
      this._state = new CameraCaptureState(this._baseId, this._options())
      if (this._earlyValue !== undefined) this._state.setValue(this._earlyValue)
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectCameraCapture(this._root, this._state, {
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

  get value(): File | null { return this._state ? this._state.value : this._earlyValue ?? this._defaultValue ?? null }
  set value(value: File | null) {
    if (this._state) this._state.setValue(value)
    else this._earlyValue = value
    this._render()
  }

  /** Value of an untouched field and after a form reset. Set it before the element is connected. */
  get defaultValue(): File | null { return this._defaultValue ?? null }
  set defaultValue(value: File | null) {
    this._defaultValue = value
    this._render()
  }

  get labels(): Partial<CameraCaptureLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<CameraCaptureLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get mediaProvider(): MediaDeviceProvider | undefined { return this._mediaProvider }
  set mediaProvider(provider: MediaDeviceProvider | undefined) {
    this._mediaProvider = provider
    this._render()
  }

  get captureFrame(): CameraCaptureOptions['captureFrame'] { return this._captureFrame }
  set captureFrame(fn: CameraCaptureOptions['captureFrame']) {
    this._captureFrame = fn
    this._render()
  }

  checkValidity() { return this._file.checkValidity() }
  reportValidity() { return this._file.reportValidity() }
  override focus(options?: FocusOptions) {
    this._root.querySelector<HTMLElement>('.camera-capture-button:not([hidden], :disabled)')?.focus(options)
  }

  private _num(name: string): number | undefined {
    const raw = this.getAttribute(name)
    if (raw === null || raw === '') return undefined
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  private _options(): CameraCaptureOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    return {
      defaultValue: this._defaultValue,
      src: text('src'),
      maxSize: this._num('max-size'),
      maxDimension: this._num('max-dimension'),
      facingMode: text('facing-mode') as CameraFacingMode | undefined,
      accept: text('accept'),
      mediaProvider: this._mediaProvider,
      captureFrame: this._captureFrame,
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
    const { _baseId: id, _root: root, _label: label, _file: file, _video: video } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = file.id = `${id}-file`
    file.type = 'file'

    video.playsInline = true
    video.muted = true
    video.autoplay = true
    this._stage.append(video, this._preview, this._empty)

    const actions = el('div', 'camera-capture-actions')
    actions.append(this._open, this._snap, this._switch, this._close, this._retake, this._upload, this._remove)

    this._deviceError.id = `${id}-device-error`
    this._deviceError.setAttribute('role', 'alert')
    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')

    root.append(label, this._stage, actions, file, this._deviceError, this._help, this._error, this._status)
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
    setData(root, 'phase', view.phase)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    this._video.hidden = !view.cameraActive
    this._video.setAttribute('aria-label', view.labels.livePreviewLabel)
    this._preview.hidden = !view.showPreview
    this._preview.alt = view.labels.previewAlt
    setAttr(this._preview, 'src', view.src || null)
    this._empty.hidden = view.cameraActive || view.showPreview
    this._empty.textContent = view.emptyText

    this._open.textContent = view.labels.openCamera
    this._open.hidden = view.cameraActive || view.hasPhoto
    this._open.disabled = view.locked
    setAttr(this._open, 'aria-disabled', view.cameraBusy ? 'true' : null)
    this._snap.textContent = view.labels.takePhoto
    this._snap.hidden = !view.cameraActive
    this._snap.disabled = view.locked
    this._switch.textContent = view.labels.switchCamera
    this._switch.hidden = !view.cameraActive
    this._switch.disabled = view.locked
    this._close.textContent = view.labels.closeCamera
    this._close.hidden = !view.cameraActive && !view.cameraBusy
    this._close.disabled = view.locked
    this._retake.textContent = view.labels.retake
    this._retake.hidden = view.cameraActive || !view.hasPhoto
    this._retake.disabled = view.locked
    setAttr(this._retake, 'aria-disabled', view.cameraBusy ? 'true' : null)
    this._upload.textContent = view.labels.uploadPhoto
    this._upload.disabled = view.locked
    this._remove.textContent = view.labels.removePhoto
    this._remove.hidden = !view.hasPhoto
    this._remove.disabled = view.locked

    setData(file, 'name', this.getAttribute('name'))
    setAttr(file, 'aria-label', view.groupLabel ?? null)
    setAttr(file, 'aria-labelledby', view.groupLabelledby ?? null)
    file.accept = view.accept
    file.disabled = !!options.disabled
    file.required = view.behavior === 'native' && view.inputRequired
    setAttr(file, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(file, 'aria-describedby', view.describedBy ?? null)
    setAttr(file, 'aria-invalid', view.error ? 'true' : null)

    this._fill(this._deviceError, view.deviceError)
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncCameraCapture(root, view, this._state.stream)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
