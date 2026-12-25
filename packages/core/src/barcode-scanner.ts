import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { attachMediaStream, createMediaDeviceSession } from './media-device.js'
import type { MediaDeviceError, MediaDeviceErrorReason, MediaDeviceProvider, MediaDeviceSession } from './media-device.js'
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
  continuous?: boolean
  scanInterval?: number
  placeholder?: string
  pattern?: string
  mediaProvider?: MediaDeviceProvider
  /** Optional custom detector (e.g. ZXing/WASM or fake detector in tests); defaults to browser `BarcodeDetector`. */
  detect?: BarcodeDetectorFn
  labels?: Partial<BarcodeScannerLabels>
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

const defaultLabels: BarcodeScannerLabels = {
  field: 'Barcode or QR code',
  inputLabel: 'Code',
  startScan: 'Scan with camera',
  stopScan: 'Stop camera',
  scanFromImage: 'Scan image',
  clear: 'Clear',
  livePreviewLabel: 'Barcode scanner camera preview',
  required: 'Scan or type a code.',
  scanning: 'Camera active. Point at a barcode or QR code.',
  stopped: 'Scanner stopped',
  scanned: code => `Scanned code: ${code}`,
  noBarcodeFound: 'No barcode or QR code was found in that image.',
  cleared: 'Code cleared',
  detectorUnsupported: 'Automatic barcode detection is not supported in this browser. Type or paste the code below.',
  errorInsecure: 'Camera access requires a secure (HTTPS) connection. Type or paste the code below.',
  errorDenied: 'Camera permission was denied. Allow access or type the code below.',
  errorNotFound: 'No camera was found on this device. Type or paste the code below.',
  errorInUse: 'The camera is already in use by another app. Type or paste the code below.',
  errorUnsupported: 'Camera access is not available in this browser. Type or paste the code below.',
  errorUnknown: 'Could not open the camera. Type or paste the code below.',
}

interface NativeBarcodeDetectorCtor {
  new (options?: { formats?: readonly string[] }): {
    detect(source: ImageBitmapSource): Promise<Array<{ rawValue: string; format: string }>>
  }
}

export function createBrowserBarcodeDetector(formats?: readonly BarcodeFormat[]): BarcodeDetectorFn | null {
  const ctor = (globalThis as { BarcodeDetector?: NativeBarcodeDetectorCtor }).BarcodeDetector
  if (typeof ctor !== 'function') return null
  try {
    const instance = new ctor(formats?.length ? { formats } : undefined)
    return async source => {
      const target = source instanceof Blob && typeof createImageBitmap === 'function'
        ? await createImageBitmap(source)
        : source
      const detected = await instance.detect(target as ImageBitmapSource)
      return detected
        .filter(item => typeof item?.rawValue === 'string' && item.rawValue.length > 0)
        .map(item => ({ rawValue: item.rawValue, format: item.format || 'unknown' }))
    }
  } catch {
    return null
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

export class BarcodeScannerState {
  noValidate = false
  private options: BarcodeScannerOptions
  private readonly id: string
  private readonly session: MediaDeviceSession
  private internalValue: string
  private lastRawValue: string
  private lastFormatState = ''
  private touched = false
  private deviceMessage = ''
  private status = ''

  constructor(id: string, options: BarcodeScannerOptions = {}) {
    this.id = id
    this.options = options
    this.session = createMediaDeviceSession()
    this.internalValue = options.defaultValue ?? ''
    this.lastRawValue = this.rawValue
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get labels(): BarcodeScannerLabels { return { ...defaultLabels, ...this.options.labels } }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.rawValue }
  get stream(): MediaStream | null { return this.session.stream }
  get scanning(): boolean { return this.session.active }
  get continuous(): boolean { return Boolean(this.options.continuous) }
  get scanInterval(): number {
    const interval = this.options.scanInterval
    return interval !== undefined && Number.isFinite(interval) && interval >= 50 ? interval : 250
  }

  resolveDetector(): BarcodeDetectorFn | null {
    return this.options.detect ?? createBrowserBarcodeDetector(this.options.formats)
  }

  sync(options: BarcodeScannerOptions): void {
    this.options = options
    if (this.locked && (this.session.active || this.session.busy)) {
      this.session.stop()
    }
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
    }
  }

  setValue(value: string): void {
    this.internalValue = value
    this.lastRawValue = this.rawValue
  }

  input(text: string): string | undefined {
    if (this.locked) return
    this.deviceMessage = ''
    return this.commit(text)
  }

  clear(): string | undefined {
    if (this.locked || !this.value) return
    this.lastFormatState = ''
    return this.commit('', this.labels.cleared)
  }

  async startScan(): Promise<MediaDeviceError | null> {
    if (this.locked) return null
    const detector = this.resolveDetector()
    if (!detector) {
      this.deviceMessage = this.labels.detectorUnsupported
      this.status = this.deviceMessage
      return { reason: 'unsupported' }
    }
    this.deviceMessage = ''
    const result = await this.session.open(
      { video: { facingMode: 'environment' }, audio: false },
      { provider: this.options.mediaProvider },
    )
    if (result.ok) {
      this.status = this.labels.scanning
      return null
    }
    if (result.error.reason !== 'aborted') {
      this.deviceMessage = describeScannerError(result.error.reason, this.labels)
      this.status = this.deviceMessage
    }
    return result.error
  }

  stopScan(announce = true): void {
    const wasActive = this.session.active || this.session.busy
    this.session.stop()
    if (wasActive && announce) this.status = this.labels.stopped
  }

  acceptScan(result: BarcodeScanResult): string | undefined {
    if (this.locked) return
    const code = result.rawValue.trim()
    if (!code) return
    this.lastFormatState = result.format || 'unknown'
    this.deviceMessage = ''
    if (!this.continuous) this.session.stop()
    const announcement = this.labels.scanned(code)
    if (code === this.value) {
      this.status = announcement
      return undefined
    }
    return this.commit(code, announcement)
  }

  reportNoBarcode(): void {
    this.deviceMessage = this.labels.noBarcodeFound
    this.status = this.deviceMessage
  }

  reportDetectorUnsupported(): void {
    this.deviceMessage = this.labels.detectorUnsupported
    this.status = this.deviceMessage
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.session.stop()
    this.internalValue = this.options.defaultValue ?? ''
    this.lastRawValue = this.rawValue
    this.lastFormatState = ''
    this.touched = false
    this.deviceMessage = ''
    this.status = ''
  }

  dispose(): void {
    this.session.dispose()
  }

  private commit(next: string, announcement?: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
    }
    if (announcement !== undefined) this.status = announcement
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
    return {
      value,
      placeholder: placeholder ?? '',
      pattern,
      scanning: this.session.active,
      busy: this.session.busy,
      canClear: !this.locked && value.length > 0,
      lastFormat: this.lastFormatState,
      labels,
      groupLabel: ariaLabelledby || visibleLabel ? undefined : ariaLabel || labels.field,
      groupLabelledby: ariaLabelledby || (visibleLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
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
  let scanTimer: ReturnType<typeof setTimeout> | undefined

  const clearScanTimer = () => {
    if (scanTimer !== undefined) {
      clearTimeout(scanTimer)
      scanTimer = undefined
    }
  }

  const commit = (value?: string, scanResult?: BarcodeScanResult) => {
    syncBarcodeScanner(root, state.view, state.stream)
    if (value !== undefined) binding.onValueChange(value)
    if (scanResult) binding.onScan?.(scanResult)
    binding.render()
  }

  const scheduleDetect = () => {
    clearScanTimer()
    if (signal.aborted || !state.scanning) return
    const detector = state.resolveDetector()
    if (!detector) return
    scanTimer = setTimeout(() => {
      scanTimer = undefined
      if (signal.aborted || !state.scanning) return
      const video = root.querySelector<HTMLVideoElement>('.barcode-scanner-video')
      if (!video) return
      void detector(video).then(results => {
        if (signal.aborted || !state.scanning) return
        const hit = results.find(item => item.rawValue.trim().length > 0)
        if (hit) {
          const next = state.acceptScan(hit)
          commit(next, hit)
          if (state.scanning) scheduleDetect()
        } else {
          scheduleDetect()
        }
      }, () => {
        if (!signal.aborted && state.scanning) scheduleDetect()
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
      clearScanTimer()
      const pending = state.startScan()
      commit()
      void pending.then(error => {
        if (signal.aborted) return
        commit()
        if (!error && state.scanning) scheduleDetect()
      })
    } else if (action === 'stop') {
      clearScanTimer()
      state.stopScan(true)
      commit()
    } else if (action === 'image') {
      root.querySelector<HTMLInputElement>('.barcode-scanner-file')?.click()
    } else if (action === 'clear') {
      commit(state.clear())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('barcode-scanner-file')) return
    const file = target.files?.[0]
    target.value = ''
    if (!file || state.locked) return
    const detector = state.resolveDetector()
    if (!detector) {
      state.reportDetectorUnsupported()
      commit()
      return
    }
    void detector(file).then(results => {
      if (signal.aborted) return
      const hit = results.find(item => item.rawValue.trim().length > 0)
      if (hit) {
        const next = state.acceptScan(hit)
        commit(next, hit)
      } else {
        state.reportNoBarcode()
        commit()
      }
    }, () => {
      if (!signal.aborted) {
        state.reportNoBarcode()
        commit()
      }
    })
  }, { signal })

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
      clearScanTimer()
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
    clearScanTimer()
    events.abort()
    state.stopScan(false)
    attachMediaStream(root.querySelector<HTMLVideoElement>('.barcode-scanner-video'), null)
  }
}
