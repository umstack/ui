import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import {
  attachMediaStream,
  createMediaDeviceSession,
  isSafeMediaUrl,
  readBlobAsDataUrl,
} from './media-device.js'
import type { MediaDeviceError, MediaDeviceErrorReason, MediaDeviceProvider, MediaDeviceSession } from './media-device.js'
import type { ValidationBehavior } from './types.js'

export type CameraCaptureVariant = 'flat' | 'bordered' | 'faded'
export type CameraFacingMode = 'user' | 'environment'

export interface CameraCaptureLabels {
  field: string
  openCamera: string
  closeCamera: string
  takePhoto: string
  switchCamera: string
  retake: string
  uploadPhoto: string
  removePhoto: string
  empty: string
  previewAlt: string
  livePreviewLabel: string
  required: string
  invalidFile: string
  cameraOpening: string
  cameraActive: string
  cameraClosed: string
  photoCaptured: string
  photoUploaded: string
  photoRemoved: string
  errorInsecure: string
  errorDenied: string
  errorNotFound: string
  errorInUse: string
  errorUnsupported: string
  errorUnknown: string
}

export interface CameraCaptureOptions {
  /** Image data URL or safe URL, or empty when no photo is taken. */
  value?: string
  defaultValue?: string
  facingMode?: CameraFacingMode
  accept?: string
  /** Optional dependency injection for camera streams (used in tests and custom runtimes). */
  mediaProvider?: MediaDeviceProvider
  /** Optional custom frame capture function; defaults to drawing `<video>` onto a `<canvas>`. */
  captureFrame?: (video: HTMLVideoElement) => string | null
  labels?: Partial<CameraCaptureLabels>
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

export type CameraCapturePhase = 'idle' | 'opening' | 'live' | 'captured'

export interface CameraCaptureView {
  value: string
  hasPhoto: boolean
  phase: CameraCapturePhase
  facingMode: CameraFacingMode
  accept: string
  labels: CameraCaptureLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  deviceError: string
  behavior: ValidationBehavior
  inputRequired: boolean
  locked: boolean
  cameraActive: boolean
  cameraBusy: boolean
  status: string
}

const defaultLabels: CameraCaptureLabels = {
  field: 'Photo',
  openCamera: 'Open camera',
  closeCamera: 'Close camera',
  takePhoto: 'Take photo',
  switchCamera: 'Switch camera',
  retake: 'Retake',
  uploadPhoto: 'Upload photo',
  removePhoto: 'Remove',
  empty: 'No photo taken yet. Open your camera or upload a photo.',
  previewAlt: 'Captured photo preview',
  livePreviewLabel: 'Live camera preview',
  required: 'Take or upload a photo.',
  invalidFile: 'Choose a valid image file.',
  cameraOpening: 'Requesting camera access…',
  cameraActive: 'Camera is active',
  cameraClosed: 'Camera closed',
  photoCaptured: 'Photo captured',
  photoUploaded: 'Photo selected',
  photoRemoved: 'Photo removed',
  errorInsecure: 'Camera access requires a secure (HTTPS) connection. Upload a photo instead.',
  errorDenied: 'Camera permission was denied. Allow access or upload a photo instead.',
  errorNotFound: 'No camera was found on this device. Upload a photo instead.',
  errorInUse: 'The camera is already in use by another app. Upload a photo instead.',
  errorUnsupported: 'Camera access is not available in this browser. Upload a photo instead.',
  errorUnknown: 'Could not open the camera. Upload a photo instead.',
}

export function describeCameraError(reason: MediaDeviceErrorReason, labels: CameraCaptureLabels): string {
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

export function captureVideoFrame(video: HTMLVideoElement): string | null {
  const width = video.videoWidth || 640
  const height = video.videoHeight || 480
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(video, 0, 0, width, height)
  return canvas.toDataURL('image/png')
}

export class CameraCaptureState {
  noValidate = false
  private options: CameraCaptureOptions
  private readonly id: string
  private readonly session: MediaDeviceSession
  private internalValue: string
  private lastRawValue: string
  private facing: CameraFacingMode
  private touched = false
  private fileError = ''
  private deviceErrorReason: MediaDeviceErrorReason | null = null
  private status = ''

  constructor(id: string, options: CameraCaptureOptions = {}) {
    this.id = id
    this.options = options
    this.session = createMediaDeviceSession()
    this.facing = options.facingMode ?? 'environment'
    this.internalValue = this.sanitize(options.defaultValue)
    this.lastRawValue = this.rawValue
  }

  private sanitize(value: string | undefined): string {
    return value && isSafeMediaUrl(value, 'image') ? value.trim() : ''
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get labels(): CameraCaptureLabels { return { ...defaultLabels, ...this.options.labels } }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.sanitize(this.rawValue) }
  get stream(): MediaStream | null { return this.session.stream }
  get mediaProvider(): MediaDeviceProvider | undefined { return this.options.mediaProvider }
  get captureFrame(): ((video: HTMLVideoElement) => string | null) | undefined { return this.options.captureFrame }

  sync(options: CameraCaptureOptions): void {
    const previousFacing = this.options.facingMode
    this.options = options
    if (options.facingMode && options.facingMode !== previousFacing && !this.session.active) {
      this.facing = options.facingMode
    }
    if (this.locked && (this.session.active || this.session.busy)) {
      this.session.stop()
    }
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
    }
  }

  setValue(value: string): void {
    this.internalValue = this.sanitize(value)
    this.lastRawValue = this.rawValue
    this.fileError = ''
  }

  async openCamera(): Promise<MediaDeviceError | null> {
    if (this.locked) return null
    this.fileError = ''
    this.deviceErrorReason = null
    this.status = this.labels.cameraOpening
    const result = await this.session.open(
      { video: { facingMode: this.facing }, audio: false },
      { provider: this.options.mediaProvider },
    )
    if (result.ok) {
      this.deviceErrorReason = null
      this.status = this.labels.cameraActive
      return null
    }
    if (result.error.reason !== 'aborted') {
      this.deviceErrorReason = result.error.reason
      this.status = describeCameraError(result.error.reason, this.labels)
    }
    return result.error
  }

  async switchCamera(): Promise<MediaDeviceError | null> {
    if (this.locked) return null
    this.facing = this.facing === 'environment' ? 'user' : 'environment'
    if (this.session.active || this.session.busy) {
      return this.openCamera()
    }
    return null
  }

  closeCamera(): void {
    const wasOpen = this.session.active || this.session.busy
    this.session.stop()
    if (wasOpen) this.status = this.labels.cameraClosed
  }

  acceptPhoto(dataUrl: string, source: 'camera' | 'upload'): string | undefined {
    if (this.locked) return
    const safe = this.sanitize(dataUrl)
    if (!safe) {
      this.fileError = this.labels.invalidFile
      this.status = this.fileError
      return
    }
    this.fileError = ''
    this.deviceErrorReason = null
    if (source === 'camera') this.session.stop()
    return this.commit(safe, source === 'camera' ? this.labels.photoCaptured : this.labels.photoUploaded)
  }

  setFileError(): void {
    this.fileError = this.labels.invalidFile
    this.status = this.fileError
  }

  removePhoto(): string | undefined {
    if (!this.value || this.locked) return
    this.fileError = ''
    return this.commit('', this.labels.photoRemoved)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.session.stop()
    this.internalValue = this.sanitize(this.options.defaultValue)
    this.lastRawValue = this.rawValue
    this.touched = false
    this.fileError = ''
    this.deviceErrorReason = null
    this.status = ''
  }

  dispose(): void {
    this.session.dispose()
  }

  private commit(next: string, announcement: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
    }
    this.status = announcement
    return next
  }

  get view(): CameraCaptureView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, accept,
    } = this.options
    const labels = this.labels
    const value = this.value
    const hasPhoto = value.length > 0
    const cameraActive = this.session.active
    const cameraBusy = this.session.busy
    const phase: CameraCapturePhase = cameraActive
      ? 'live'
      : cameraBusy
        ? 'opening'
        : hasPhoto
          ? 'captured'
          : 'idle'
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const deviceError = this.deviceErrorReason ? describeCameraError(this.deviceErrorReason, labels) : ''
    const missing = required && !this.locked && !hasPhoto ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    return {
      value,
      hasPhoto,
      phase,
      facingMode: this.facing,
      accept: accept ?? 'image/*',
      labels,
      groupLabel: ariaLabelledby || visibleLabel ? undefined : ariaLabel || labels.field,
      groupLabelledby: ariaLabelledby || (visibleLabel ? `${this.id}-label` : undefined),
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
        deviceError ? `${this.id}-device-error` : undefined,
      ),
      error,
      deviceError,
      behavior,
      inputRequired: !!required && !hasPhoto,
      locked: this.locked,
      cameraActive,
      cameraBusy,
      status: this.status,
    }
  }
}

export function syncCameraCapture(root: HTMLElement, view: CameraCaptureView, stream: MediaStream | null): void {
  const hidden = root.querySelector<HTMLInputElement>('.camera-capture-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const video = root.querySelector<HTMLVideoElement>('.camera-capture-video')
  attachMediaStream(video, view.cameraActive ? stream : null)
}

export interface CameraCaptureBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectCameraCapture(
  root: HTMLElement,
  state: CameraCaptureState,
  binding: CameraCaptureBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const commit = (value?: string) => {
    syncCameraCapture(root, state.view, state.stream)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.camera-capture-button') : null
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'open' || action === 'retake') {
      const pending = state.openCamera()
      commit()
      void pending.then(() => {
        if (!signal.aborted) commit()
      })
    } else if (action === 'close') {
      state.closeCamera()
      commit()
    } else if (action === 'switch') {
      const pending = state.switchCamera()
      commit()
      void pending.then(() => {
        if (!signal.aborted) commit()
      })
    } else if (action === 'snap') {
      const video = root.querySelector<HTMLVideoElement>('.camera-capture-video')
      if (!video || !state.stream) return
      const frame = (state.captureFrame ?? captureVideoFrame)(video)
      if (frame) {
        commit(state.acceptPhoto(frame, 'camera'))
      } else {
        state.setFileError()
        commit()
      }
    } else if (action === 'upload') {
      root.querySelector<HTMLInputElement>('.camera-capture-file')?.click()
    } else if (action === 'remove') {
      commit(state.removePhoto())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('camera-capture-file')) return
    const file = target.files?.[0]
    target.value = ''
    if (!file || state.locked) return
    if (file.type && !file.type.startsWith('image/')) {
      state.setFileError()
      commit()
      return
    }
    void readBlobAsDataUrl(file, signal).then(url => {
      if (signal.aborted) return
      if (!url) {
        state.setFileError()
        commit()
        return
      }
      commit(state.acceptPhoto(url, 'upload'))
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
    state.closeCamera()
    attachMediaStream(root.querySelector<HTMLVideoElement>('.camera-capture-video'), null)
  }
}
