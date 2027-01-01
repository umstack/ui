import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { attachMediaStream, createMediaDeviceSession } from './media-device.js'
import { connectPageLeave, keepFieldFocus } from './media-file.js'
import type { MediaDeviceErrorReason, MediaDeviceProvider, MediaDeviceSession } from './media-device.js'
import type { ValidationBehavior } from './types.js'

export type BarcodeScannerVariant = 'flat' | 'bordered' | 'faded'

export type BarcodeFormat =
  | 'qr_code'
  | 'ean_13'
  | 'ean_8'
  | 'code_128'
  | 'code_39'
  | 'upc_a'
  | 'upc_e'
  | 'pdf417'
  | 'data_matrix'
  | 'aztec'
  | 'itf'

export interface BarcodeScanResult {
  rawValue: string
  format: string
}

/** Reads codes from the camera picture or from a chosen file. Resolve to an empty list when there is none. */
export type BarcodeDetectorFn = (source: HTMLVideoElement | Blob) => Promise<readonly BarcodeScanResult[]>

export interface BarcodeScannerLabels {
  field: string
  inputLabel: string
  startScan: string
  stopScan: string
  scanFromImage: string
  clear: string
  livePreviewLabel: string
  required: string
  scanning: string
  stopped: string
  scanned: (code: string) => string
  noBarcodeFound: string
  cleared: string
  detectorUnsupported: string
  errorInsecure: string
  errorDenied: string
  errorNotFound: string
  errorInUse: string
  errorUnsupported: string
  errorUnknown: string
}

export interface BarcodeScannerOptions {
  value?: string
  defaultValue?: string
  formats?: readonly BarcodeFormat[]
  /** Keeps the camera on after a code. Each code is reported once while it stays in view. */
  continuous?: boolean
  scanInterval?: number
  placeholder?: string
  pattern?: string
  mediaProvider?: MediaDeviceProvider
  /**
   * Your own decoder, such as a WebAssembly one. Without it the field uses the browser's `BarcodeDetector`,
   * which most desktop browsers and Safari do not have. There the field only offers typing.
   */
  detect?: BarcodeDetectorFn
  labels?: Partial<BarcodeScannerLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
}

export interface BarcodeScannerView {
  value: string
  placeholder: string
  pattern: string | undefined
  scanning: boolean
  busy: boolean
  canClear: boolean
  /** False when neither the browser nor the application can read codes. */
  canScan: boolean
  /** Says that scanning is not available here, or empty. */
  hint: string
  lastFormat: string
  labels: BarcodeScannerLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  deviceError: string
  behavior: ValidationBehavior
  inputRequired: boolean
  locked: boolean
  status: string
}

const barcodeScannerLabels = /* @__PURE__ */ labelTable<BarcodeScannerLabels>(({ t }) => ({
  field: t('barcodeScanner.field', 'Barcode or QR code'),
  inputLabel: t('barcodeScanner.inputLabel', 'Code'),
  startScan: t('barcodeScanner.startScan', 'Scan with camera'),
  stopScan: t('barcodeScanner.stopScan', 'Stop camera'),
  scanFromImage: t('barcodeScanner.scanFromImage', 'Scan image'),
  clear: t('barcodeScanner.clear', 'Clear'),
  livePreviewLabel: t('barcodeScanner.livePreviewLabel', 'Barcode scanner camera preview'),
  required: t('barcodeScanner.required', 'Scan or type a code.'),
  scanning: t('barcodeScanner.scanning', 'Camera active. Point at a barcode or QR code.'),
  stopped: t('barcodeScanner.stopped', 'Scanner stopped'),
  scanned: code => t('barcodeScanner.scanned', 'Scanned code: {code}', { code }),
  noBarcodeFound: t('barcodeScanner.noBarcodeFound', 'No barcode or QR code was found in that image.'),
  cleared: t('barcodeScanner.cleared', 'Code cleared'),
  detectorUnsupported: t('barcodeScanner.detectorUnsupported', 'This browser cannot read codes from a camera or a picture. Type or paste the code.'),
  errorInsecure: t('barcodeScanner.errorInsecure', 'Camera access requires a secure (HTTPS) connection. Type or paste the code.'),
  errorDenied: t('barcodeScanner.errorDenied', 'Camera permission was denied. Allow access or type the code.'),
  errorNotFound: t('barcodeScanner.errorNotFound', 'No camera was found on this device. Type or paste the code.'),
  errorInUse: t('barcodeScanner.errorInUse', 'The camera is already in use by another app. Type or paste the code.'),
  errorUnsupported: t('barcodeScanner.errorUnsupported', 'Camera access is not available in this browser. Type or paste the code.'),
  errorUnknown: t('barcodeScanner.errorUnknown', 'Could not open the camera. Type or paste the code.'),
}))

interface NativeBarcodeDetectorCtor {
  new (options?: { formats?: readonly string[] }): {
    detect(source: ImageBitmapSource): Promise<Array<{ rawValue: string; format: string }>>
  }
  getSupportedFormats(): Promise<string[]>
}

/**
 * Detector of this browser, or `null`. The class alone proves nothing: on systems without a decoder
 * it exists and supports no format.
 */
export async function createBrowserBarcodeDetector(formats?: readonly BarcodeFormat[]): Promise<BarcodeDetectorFn | null> {
  const ctor = (globalThis as { BarcodeDetector?: NativeBarcodeDetectorCtor }).BarcodeDetector
  if (typeof ctor !== 'function') return null
  const supported = await ctor.getSupportedFormats().then(list => list, () => [])
  const usable = formats?.length ? supported.filter(format => formats.includes(format as BarcodeFormat)) : supported
  if (!usable.length) return null
  const detector = new ctor({ formats: usable })
  return async source => {
    if (!(source instanceof Blob)) return detector.detect(source)
    const bitmap = await createImageBitmap(source)
    return detector.detect(bitmap).finally(() => bitmap.close())
  }
}

export function describeScannerError(reason: MediaDeviceErrorReason, labels: BarcodeScannerLabels): string {
  switch (reason) {
    case 'insecure': return labels.errorInsecure
    case 'denied': return labels.errorDenied
    case 'not-found': return labels.errorNotFound
    case 'in-use': return labels.errorInUse
    case 'unsupported': return labels.errorUnsupported
    case 'aborted': return ''
    default: return labels.errorUnknown
  }
}

/** A text input drops line breaks, so the accepted value drops them too. */
const cleanCode = (code: string) => code.replace(/[\r\n]+/g, '').trim()

export class BarcodeScannerState {
  noValidate = false
  private options: BarcodeScannerOptions
  private readonly id: string
  private readonly session: MediaDeviceSession = createMediaDeviceSession()
  private internalValue: string
  /** `undefined` until the browser was asked, which happens only in a browser and never on a server. */
  private browserDetector: BarcodeDetectorFn | null | undefined
  private search: { formats: string; done: Promise<void> } | undefined
  /** Code that is still in view, so that a continuous scan reports it once. */
  private inView = ''
  /** Identity of the picture being read. A reset or a newer action drops it. */
  private job: object | undefined
  private lastFormatState = ''
  private touched = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private deviceProblem: ((labels: BarcodeScannerLabels) => string) | undefined
  private status = ''

  constructor(id: string, options: BarcodeScannerOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
  }

  private get deviceMessage(): string { return this.deviceProblem ? this.deviceProblem(this.labels) : '' }
  private get labels(): BarcodeScannerLabels { return barcodeScannerLabels(this.options.labels, this.options.i18n) }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.options.value ?? this.internalValue }
  get stream(): MediaStream | null { return this.session.stream }
  get scanInterval(): number {
    const interval = this.options.scanInterval
    return interval !== undefined && Number.isFinite(interval) && interval >= 50 ? interval : 250
  }
  get detector(): BarcodeDetectorFn | null { return this.options.detect ?? this.browserDetector ?? null }

  /** Asks the browser which codes it reads, once for each list of formats. */
  async findDetector(): Promise<void> {
    if (this.options.detect) return
    const formats = this.options.formats?.join() ?? ''
    if (this.search?.formats !== formats) {
      const search = this.search = {
        formats,
        done: createBrowserBarcodeDetector(this.options.formats).then(detector => {
          if (this.search === search) this.browserDetector = detector
        }),
      }
    }
    return this.search.done
  }

  disconnect(): void {
    this.job = undefined
    this.session.stop()
  }

  sync(options: BarcodeScannerOptions): void {
    this.options = options
    if (this.locked) this.stopScan()
  }

  setValue(value: string): void { this.internalValue = value }

  input(text: string): string | undefined {
    if (this.locked) return
    this.job = undefined
    this.deviceProblem = undefined
    return this.commit(text)
  }

  clear(): string | undefined {
    if (this.locked || !this.value) return
    this.lastFormatState = ''
    this.status = this.labels.cleared
    return this.commit('')
  }

  /** Asks for the camera. Call it only from a press. `onEnded` runs when the camera stops by itself. */
  async startScan(onEnded?: () => void): Promise<void> {
    if (this.locked || this.session.busy) return
    const job = this.job = {}
    this.deviceProblem = undefined
    this.inView = ''
    await this.findDetector()
    if (this.job !== job || !this.detector) return
    this.job = undefined
    const result = await this.session.open({ video: { facingMode: 'environment' }, audio: false }, {
      provider: this.options.mediaProvider,
      onEnded: () => {
        this.status = this.labels.stopped
        onEnded?.()
      },
    })
    if (result.ok) this.status = this.labels.scanning
    else if (result.error.reason !== 'aborted') {
      const { reason } = result.error
      this.deviceProblem = labels => describeScannerError(reason, labels)
    }
  }

  stopScan(): void {
    this.job = undefined
    if (!this.session.active && !this.session.busy) return
    this.session.stop()
    this.status = this.labels.stopped
  }

  /** Takes what the camera sees now. Returns the new code, or `undefined` when nothing new is in view. */
  acceptFrame(results: readonly BarcodeScanResult[]): BarcodeScanResult | undefined {
    const hit = results.find(result => cleanCode(result.rawValue))
    if (!hit) {
      this.inView = ''
      return
    }
    if (hit.rawValue === this.inView) return
    this.inView = hit.rawValue
    if (!this.options.continuous) this.session.stop()
    return hit
  }

  /** Reads a chosen picture. */
  async scanPicture(file: Blob): Promise<BarcodeScanResult | undefined> {
    if (this.locked) return
    const job = this.job = {}
    this.deviceProblem = undefined
    await this.findDetector()
    const { detector } = this
    if (this.job !== job || !detector) return
    // A file that is not a picture is a picture without a code.
    const results = await detector(file).then(found => found, () => [])
    if (this.job !== job) return
    this.job = undefined
    const hit = results.find(result => cleanCode(result.rawValue))
    if (!hit) this.deviceProblem = labels => labels.noBarcodeFound
    return hit
  }

  /** Writes a found code into the field. It is only text: the field never opens or runs it. */
  acceptCode(result: BarcodeScanResult): string | undefined {
    const code = cleanCode(result.rawValue)
    this.lastFormatState = result.format || 'unknown'
    this.deviceProblem = undefined
    this.status = this.labels.scanned(code.length > 80 ? `${code.slice(0, 80)}…` : code)
    return this.commit(code)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.job = undefined
    this.session.stop()
    this.internalValue = this.options.defaultValue ?? ''
    this.lastFormatState = ''
    this.touched = false
    this.deviceProblem = undefined
    this.status = ''
  }

  private commit(next: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) this.internalValue = next
    return next
  }

  get view(): BarcodeScannerView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, placeholder, pattern,
    } = this.options
    const labels = this.labels
    const value = this.value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const missing = required && !this.locked && !value.trim() ? labels.required : ''
    const error = errorMessage || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    // Until the browser answered, on a server too, the buttons are shown as if it could scan.
    const canScan = Boolean(this.options.detect) || this.browserDetector !== null
    return {
      value,
      placeholder: placeholder ?? '',
      pattern,
      scanning: this.session.active,
      busy: this.session.busy,
      canClear: !this.locked && value.length > 0,
      canScan,
      hint: canScan ? '' : labels.detectorUnsupported,
      lastFormat: this.lastFormatState,
      labels,
      groupLabel: ariaLabelledby || visibleLabel ? undefined : ariaLabel || labels.field,
      groupLabelledby: ariaLabelledby || (visibleLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
        canScan ? undefined : `${this.id}-hint`,
        this.deviceMessage ? `${this.id}-device-error` : undefined,
      ),
      error,
      deviceError: this.deviceMessage,
      behavior,
      inputRequired: !!required,
      locked: this.locked,
      status: this.status,
    }
  }
}

export function syncBarcodeScanner(root: HTMLElement, view: BarcodeScannerView, stream: MediaStream | null): void {
  const input = root.querySelector<HTMLInputElement>('.barcode-scanner-input')
  if (input && input.value !== view.value) input.value = view.value
  const video = root.querySelector<HTMLVideoElement>('.barcode-scanner-video')
  attachMediaStream(video, view.scanning ? stream : null)
  keepFieldFocus(root, () => [
    '.barcode-scanner-button[data-action="stop"]', '.barcode-scanner-button[data-action="scan"]', '.barcode-scanner-input',
  ])
}

export interface BarcodeScannerBinding {
  onValueChange(value: string): void
  onScan?(result: BarcodeScanResult): void
  render(): void
}

export function connectBarcodeScanner(
  root: HTMLElement,
  state: BarcodeScannerState,
  binding: BarcodeScannerBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const fileInput = () => root.querySelector<HTMLInputElement>('.barcode-scanner-file')
  let timer: ReturnType<typeof setTimeout> | undefined

  const commit = (value?: string) => {
    if (signal.aborted) return
    syncBarcodeScanner(root, state.view, state.stream)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }
  const accept = (hit: BarcodeScanResult) => {
    commit(state.acceptCode(hit))
    binding.onScan?.(hit)
  }

  const watch = (stream: MediaStream) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const video = root.querySelector<HTMLVideoElement>('.barcode-scanner-video')
      const { detector } = state
      if (state.stream !== stream || !video || !detector) return
      // The camera has no picture yet, or this picture cannot be read: look again.
      void detector(video).then(results => results, () => []).then(results => {
        if (signal.aborted || state.stream !== stream) return
        const hit = state.acceptFrame(results)
        if (hit) accept(hit)
        if (state.stream === stream) watch(stream)
      })
    }, state.scanInterval)
  }

  root.addEventListener('input', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('barcode-scanner-input')) return
    commit(state.input(target.value))
  }, { signal })

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.barcode-scanner-button') : null
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'scan') {
      const pending = state.startScan(() => commit())
      commit()
      void pending.then(() => {
        commit()
        if (!signal.aborted && state.stream) watch(state.stream)
      })
    } else if (action === 'stop') {
      state.stopScan()
      commit()
    } else if (action === 'image') {
      fileInput()?.click()
    } else if (action === 'clear') {
      commit(state.clear())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const input = fileInput()
    if (!input || event.target !== input) return
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    void state.scanPicture(file).then(hit => {
      if (signal.aborted) return
      if (hit) accept(hit)
      else commit()
    })
  }, { signal })

  connectPageLeave(signal, gone => {
    // The permission prompt itself can hide the page, so a hidden page stops only a camera that is on.
    if (!gone && !state.stream) return
    state.stopScan()
    commit()
  })
  void state.findDetector().then(() => commit())

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      commit()
    },
    invalid: () => {
      state.showValidation()
      commit()
    },
    reset: () => {
      state.reset()
      commit()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      commit()
    },
  })

  return () => {
    events.abort()
    clearTimeout(timer)
    state.disconnect()
    attachMediaStream(root.querySelector<HTMLVideoElement>('.barcode-scanner-video'), null)
  }
}
