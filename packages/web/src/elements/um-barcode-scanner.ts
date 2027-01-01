import '@umstack/core/css/barcode-scanner'
import {
  accessibilityAttributes,
  BarcodeScannerState,
  connectBarcodeScanner,
  syncBarcodeScanner,
} from '@umstack/core'
import type {
  BarcodeDetectorFn,
  BarcodeFormat,
  BarcodeScannerLabels,
  BarcodeScannerOptions,
  MediaDeviceProvider,
  ValidationBehavior,
} from '@umstack/core'
import { setAttr, setData } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type {
  BarcodeDetectorFn,
  BarcodeFormat,
  BarcodeScannerLabels,
  BarcodeScannerVariant,
  BarcodeScanResult,
} from '@umstack/core'

function el<Name extends keyof HTMLElementTagNameMap>(name: Name, className: string) {
  const node = document.createElement(name)
  node.className = className
  return node
}

function actionBtn(action: string) {
  const button = el('button', 'barcode-scanner-button')
  button.type = 'button'
  button.dataset.action = action
  return button
}

/** Form field for scanning a barcode/QR code with the camera or typing it directly. Emits `um-value-change` and `um-scan`. */
export class UmBarcodeScanner extends HTMLElement {
  static observedAttributes = [
    ...accessibilityAttributes, 'value', 'default-value', 'placeholder', 'pattern', 'continuous',
    'scan-interval', 'name', 'label', 'description', 'error-message', 'required', 'disabled',
    'readonly', 'variant', 'radius', 'validation-behavior',
  ]
  private static _counter = 0
  private readonly _baseId = `um-barcode-scanner-${++UmBarcodeScanner._counter}`
  private _state: BarcodeScannerState | undefined
  private _initialValue = ''
  private _disconnect: (() => void) | undefined
  private _labelOverrides: Partial<BarcodeScannerLabels> | undefined
  private _formats: readonly BarcodeFormat[] | undefined
  private _mediaProvider: MediaDeviceProvider | undefined
  private _detect: BarcodeDetectorFn | undefined
  private _stopI18n: (() => void) | undefined

  private readonly _root = el('div', 'barcode-scanner')
  private readonly _label = el('label', 'barcode-scanner-label')
  private readonly _input = el('input', 'barcode-scanner-input')
  private readonly _scan = actionBtn('scan')
  private readonly _stop = actionBtn('stop')
  private readonly _image = actionBtn('image')
  private readonly _clear = actionBtn('clear')
  private readonly _viewport = el('div', 'barcode-scanner-viewport')
  private readonly _video = el('video', 'barcode-scanner-video')
  private readonly _reticle = el('div', 'barcode-scanner-reticle')
  private readonly _file = el('input', 'barcode-scanner-file')
  private readonly _hint = el('p', 'barcode-scanner-hint')
  private readonly _deviceError = el('p', 'barcode-scanner-device-error')
  private readonly _help = el('p', 'barcode-scanner-description')
  private readonly _error = el('p', 'barcode-scanner-error')
  private readonly _status = el('p', 'barcode-scanner-status')

  connectedCallback() {
    if (!this._state) {
      this._initialValue = this.getAttribute('value') ?? this.getAttribute('default-value') ?? ''
      this._state = new BarcodeScannerState(this._baseId, { ...this._options(), defaultValue: this._initialValue })
      this._build()
    }
    this._disconnect?.()
    this._render()
    this._disconnect = connectBarcodeScanner(this._root, this._state, {
      onValueChange: value => {
        this.dispatchEvent(new CustomEvent('um-value-change', { detail: { value }, bubbles: true, composed: true }))
      },
      onScan: result => {
        this.dispatchEvent(new CustomEvent('um-scan', { detail: result, bubbles: true, composed: true }))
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

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (!this._state || previous === next) return
    if (name === 'value') this._state.setValue(next ?? '')
    this._render()
  }

  get value(): string { return this._state?.value ?? this.getAttribute('value') ?? this.getAttribute('default-value') ?? '' }
  set value(value: string) {
    this._state?.setValue(value)
    this.setAttribute('value', value)
    this._render()
  }

  get labels(): Partial<BarcodeScannerLabels> { return this._labelOverrides ?? {} }
  set labels(labels: Partial<BarcodeScannerLabels> | undefined) {
    this._labelOverrides = labels
    this._render()
  }

  get formats(): readonly BarcodeFormat[] | undefined { return this._formats }
  set formats(formats: readonly BarcodeFormat[] | undefined) {
    this._formats = formats
    this._render()
  }

  get mediaProvider(): MediaDeviceProvider | undefined { return this._mediaProvider }
  set mediaProvider(provider: MediaDeviceProvider | undefined) {
    this._mediaProvider = provider
    this._render()
  }

  get detect(): BarcodeDetectorFn | undefined { return this._detect }
  set detect(fn: BarcodeDetectorFn | undefined) {
    this._detect = fn
    this._render()
  }

  checkValidity() { return this._input.checkValidity() }
  reportValidity() { return this._input.reportValidity() }
  override focus(options?: FocusOptions) { this._input.focus(options) }

  private _options(): BarcodeScannerOptions {
    const text = (name: string) => this.getAttribute(name) ?? undefined
    const intervalRaw = text('scan-interval')
    const scanInterval = intervalRaw !== undefined && intervalRaw !== '' ? Number(intervalRaw) : undefined
    return {
      defaultValue: text('default-value') ?? this._initialValue,
      formats: this._formats,
      continuous: this.hasAttribute('continuous'),
      scanInterval: Number.isFinite(scanInterval) ? scanInterval : undefined,
      placeholder: text('placeholder'),
      pattern: text('pattern'),
      mediaProvider: this._mediaProvider,
      detect: this._detect,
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
    const { _baseId: id, _root: root, _label: label, _input: input, _video: video } = this
    root.setAttribute('role', 'group')
    label.id = `${id}-label`
    label.htmlFor = input.id = `${id}-input`
    input.type = 'text'
    input.autocomplete = 'off'
    input.setAttribute('spellcheck', 'false')

    const row = el('div', 'barcode-scanner-row')
    const actions = el('div', 'barcode-scanner-actions')
    actions.append(this._scan, this._stop, this._image, this._clear)
    row.append(input, actions)

    video.playsInline = true
    video.muted = true
    video.autoplay = true
    this._reticle.setAttribute('aria-hidden', 'true')
    this._viewport.append(video, this._reticle)

    this._file.type = 'file'
    this._file.accept = 'image/*'
    this._file.tabIndex = -1
    this._file.setAttribute('aria-hidden', 'true')

    this._hint.id = `${id}-hint`
    this._deviceError.id = `${id}-device-error`
    this._deviceError.setAttribute('role', 'alert')
    this._help.id = `${id}-description`
    this._error.id = `${id}-error`
    this._error.setAttribute('aria-live', 'polite')
    this._status.setAttribute('role', 'status')

    root.append(label, row, this._viewport, this._file, this._hint, this._deviceError, this._help, this._error, this._status)
    this.replaceChildren(root)
  }

  private _render() {
    if (!this._state) return
    const options = this._options()
    this._state.sync(options)
    const view = this._state.view
    const { _root: root, _input: input } = this

    setData(root, 'variant', this.getAttribute('variant') || 'flat')
    setData(root, 'radius', this.getAttribute('radius'))
    setData(root, 'scanning', view.scanning ? 'true' : null)
    setData(root, 'disabled', options.disabled ? 'true' : null)
    setData(root, 'readonly', options.readOnly ? 'true' : null)
    setData(root, 'required', options.required ? 'true' : null)
    setData(root, 'invalid', view.error ? 'true' : null)
    setAttr(root, 'aria-label', view.groupLabel ?? null)
    setAttr(root, 'aria-labelledby', view.groupLabelledby ?? null)

    this._fill(this._label, options.label)
    input.placeholder = view.placeholder
    setAttr(input, 'name', this.getAttribute('name'))
    setAttr(input, 'pattern', view.pattern ?? null)
    input.disabled = !!options.disabled
    input.readOnly = !!options.readOnly
    input.required = view.behavior === 'native' && view.inputRequired
    setAttr(input, 'aria-required', view.behavior === 'aria' && view.inputRequired ? 'true' : null)
    setAttr(input, 'aria-describedby', view.describedBy ?? null)
    setAttr(input, 'aria-invalid', view.error ? 'true' : null)
    if (!options.label) input.setAttribute('aria-label', view.labels.inputLabel)
    else input.removeAttribute('aria-label')

    this._scan.textContent = view.labels.startScan
    this._scan.hidden = view.scanning || view.busy || !view.canScan
    this._scan.disabled = view.locked
    this._stop.textContent = view.labels.stopScan
    this._stop.hidden = !view.scanning && !view.busy
    this._stop.disabled = view.locked
    this._image.textContent = view.labels.scanFromImage
    this._image.hidden = !view.canScan
    this._image.disabled = view.locked
    this._clear.textContent = view.labels.clear
    this._clear.disabled = view.locked
    setAttr(this._clear, 'aria-disabled', view.canClear ? null : 'true')

    this._viewport.hidden = !view.scanning
    this._video.setAttribute('aria-label', view.labels.livePreviewLabel)
    this._file.disabled = !!options.disabled

    this._fill(this._hint, view.hint)
    this._fill(this._deviceError, view.deviceError)
    this._fill(this._help, options.description)
    this._fill(this._error, view.error)
    if (this._status.textContent !== view.status) this._status.textContent = view.status
    syncBarcodeScanner(root, view, this._state.stream)
  }

  private _fill(node: HTMLElement, text = '') {
    if (node.textContent !== text) node.textContent = text
    node.hidden = !text
  }
}
