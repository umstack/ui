import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { createPictureCanvas, encodeCanvas, pictureScale, redrawPicture, scaledSize } from './media-canvas.js'
import { attachMediaStream, createMediaDeviceSession, safeFieldUrl } from './media-device.js'
import type { MediaDeviceErrorReason, MediaDeviceProvider, MediaDeviceSession } from './media-device.js'
import {
  connectFormFile,
  connectPageLeave,
  emptyFormFile,
  keepFieldFocus,
  mediaFileProblem,
  namedMediaFile,
  ObjectUrlSlot,
  syncFileValidity,
} from './media-file.js'
import type { ValidationBehavior } from './types.js'
import { formatFileSize } from './upload.js'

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
  tooLarge: (limit: string) => string
  captureFailed: string
  cameraOpening: string
  cameraActive: string
  cameraClosed: string
  processing: string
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
  /** The new photo. Pass it back from `onValueChange` to control the field; `null` means there is no new photo. */
  value?: File | null
  defaultValue?: File | null
  /** Address of a photo that is already stored. Shown until the person takes, chooses or removes a photo. */
  src?: string
  facingMode?: CameraFacingMode
  accept?: string
  /** Largest accepted file in bytes. */
  maxSize?: number
  /**
   * Longest side in pixels. A larger photo is made smaller, and every chosen photo is drawn again, which
   * removes hidden data such as the place where it was taken. Without it a chosen file is kept unchanged.
   */
  maxDimension?: number
  /** Replaces the browser's camera access, for tests and other runtimes. */
  mediaProvider?: MediaDeviceProvider
  /** Replaces taking a picture from the preview. Resolve to `null` when no picture is ready. */
  captureFrame?: (video: HTMLVideoElement) => Promise<Blob | null>
  labels?: Partial<CameraCaptureLabels>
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

export type CameraCapturePhase = 'idle' | 'opening' | 'live' | 'captured'

export interface CameraCaptureView {
  value: File | null
  /** Address of the picture to show, or empty. */
  src: string
  hasPhoto: boolean
  /** Text over the empty stage: no photo, or the name of a file this browser cannot show. */
  emptyText: string
  showPreview: boolean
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
  /** Why the form cannot be sent yet, or empty. */
  blocker: string
  locked: boolean
  cameraActive: boolean
  cameraBusy: boolean
  status: string
}

const cameraCaptureLabels = /* @__PURE__ */ labelTable<CameraCaptureLabels>(({ t }) => ({
  field: t('cameraCapture.field', 'Photo'),
  openCamera: t('cameraCapture.openCamera', 'Open camera'),
  closeCamera: t('cameraCapture.closeCamera', 'Close camera'),
  takePhoto: t('cameraCapture.takePhoto', 'Take photo'),
  switchCamera: t('cameraCapture.switchCamera', 'Switch camera'),
  retake: t('cameraCapture.retake', 'Retake'),
  uploadPhoto: t('cameraCapture.uploadPhoto', 'Upload photo'),
  removePhoto: t('cameraCapture.removePhoto', 'Remove'),
  empty: t('cameraCapture.empty', 'No photo taken yet. Open your camera or upload a photo.'),
  previewAlt: t('cameraCapture.previewAlt', 'Captured photo preview'),
  livePreviewLabel: t('cameraCapture.livePreviewLabel', 'Live camera preview'),
  required: t('cameraCapture.required', 'Take or upload a photo.'),
  invalidFile: t('cameraCapture.invalidFile', 'Choose a valid image file.'),
  tooLarge: limit => t('cameraCapture.tooLarge', 'The photo is larger than {limit}. Choose a smaller one.', { limit }),
  captureFailed: t('cameraCapture.captureFailed', 'The photo could not be taken. Try again.'),
  cameraOpening: t('cameraCapture.cameraOpening', 'Requesting camera access…'),
  cameraActive: t('cameraCapture.cameraActive', 'Camera is active'),
  cameraClosed: t('cameraCapture.cameraClosed', 'Camera closed'),
  processing: t('cameraCapture.processing', 'Preparing the photo…'),
  photoCaptured: t('cameraCapture.photoCaptured', 'Photo captured'),
  photoUploaded: t('cameraCapture.photoUploaded', 'Photo selected'),
  photoRemoved: t('cameraCapture.photoRemoved', 'Photo removed'),
  errorInsecure: t('cameraCapture.errorInsecure', 'Camera access requires a secure (HTTPS) connection. Upload a photo instead.'),
  errorDenied: t('cameraCapture.errorDenied', 'Camera permission was denied. Allow access or upload a photo instead.'),
  errorNotFound: t('cameraCapture.errorNotFound', 'No camera was found on this device. Upload a photo instead.'),
  errorInUse: t('cameraCapture.errorInUse', 'The camera is already in use by another app. Upload a photo instead.'),
  errorUnsupported: t('cameraCapture.errorUnsupported', 'Camera access is not available in this browser. Upload a photo instead.'),
  errorUnknown: t('cameraCapture.errorUnknown', 'Could not open the camera. Upload a photo instead.'),
}))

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

/** Takes the current camera picture as a JPEG file. Resolves to `null` while the camera has no picture yet. */
export async function captureVideoFrame(video: HTMLVideoElement, options: { maxDimension?: number } = {}): Promise<Blob | null> {
  const natural = { width: video.videoWidth, height: video.videoHeight }
  if (!natural.width || !natural.height) return null
  const size = scaledSize(natural, pictureScale(natural, options.maxDimension))
  const target = createPictureCanvas(size)
  if (!target) return null
  target.context.drawImage(video, 0, 0, size.width, size.height)
  return encodeCanvas(target.canvas, 'image/jpeg')
}

export class CameraCaptureState {
  noValidate = false
  private options: CameraCaptureOptions
  private readonly id: string
  private readonly session: MediaDeviceSession = createMediaDeviceSession()
  private readonly urls = new ObjectUrlSlot()
  private internalValue: File | null
  /** The stored photo was removed or replaced by the person. */
  private srcRemoved = false
  private facing: CameraFacingMode
  /** Identity of the photo being prepared. Closing, removing or resetting drops it. */
  private job: object | undefined
  /** A file this browser cannot display, such as HEIC outside Safari. */
  private unreadable: File | undefined
  private touched = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private fileProblem: ((labels: CameraCaptureLabels) => string) | undefined
  private deviceErrorReason: MediaDeviceErrorReason | null = null
  private status = ''

  constructor(id: string, options: CameraCaptureOptions = {}) {
    this.id = id
    this.options = options
    this.facing = options.facingMode ?? 'environment'
    this.internalValue = options.defaultValue ?? null
  }

  private get fileError(): string { return this.fileProblem ? this.fileProblem(this.labels) : '' }
  private get labels(): CameraCaptureLabels { return cameraCaptureLabels(this.options.labels, this.options.i18n) }
  private get accept(): string { return this.options.accept || 'image/*' }
  private get savedSrc(): string {
    const src = this.options.src
    return safeFieldUrl(src, 'image') ?? ''
  }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): File | null { return (this.options.value !== undefined ? this.options.value : this.internalValue) ?? null }
  get stream(): MediaStream | null { return this.session.stream }
  /** File for the form. An empty one says that a stored photo was removed. */
  get formFile(): File | undefined {
    return this.value ?? (this.srcRemoved && this.savedSrc ? emptyFormFile() : undefined)
  }

  connect(): void { this.urls.open() }

  disconnect(): void {
    this.job = undefined
    this.session.stop()
    this.urls.close()
  }

  sync(options: CameraCaptureOptions): void {
    const previous = this.options
    this.options = options
    if (options.facingMode && options.facingMode !== previous.facingMode && !this.session.active) this.facing = options.facingMode
    if (options.src !== previous.src) this.srcRemoved = false
    if (this.locked) this.closeCamera()
  }

  /** Replaces the uncontrolled photo from code. */
  setValue(value: File | null): void {
    this.internalValue = value
    this.fileProblem = undefined
  }

  /** Asks for the camera. Call it only from a press. `onEnded` runs when the camera stops by itself. */
  async openCamera(onEnded?: () => void): Promise<void> {
    if (this.locked || this.job) return
    this.fileProblem = undefined
    this.deviceErrorReason = null
    this.status = this.labels.cameraOpening
    const result = await this.session.open(
      // Without a wish for more, browsers answer with 640 x 480, where the text of a document is unreadable.
      { video: { facingMode: this.facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
      {
        provider: this.options.mediaProvider,
        onEnded: () => {
          this.status = this.labels.cameraClosed
          onEnded?.()
        },
      },
    )
    if (result.ok) this.status = this.labels.cameraActive
    else if (result.error.reason !== 'aborted') {
      this.deviceErrorReason = result.error.reason
      this.status = ''
    }
  }

  async switchCamera(onEnded?: () => void): Promise<void> {
    if (this.locked || this.job) return
    this.facing = this.facing === 'environment' ? 'user' : 'environment'
    if (this.session.active || this.session.busy) await this.openCamera(onEnded)
  }

  closeCamera(): void {
    this.job = undefined
    if (!this.session.active && !this.session.busy) return
    this.session.stop()
    this.status = this.labels.cameraClosed
  }

  /** Takes the photo and then stops the camera. Without a picture the camera stays open for another try. */
  async takePhoto(video: HTMLVideoElement): Promise<File | undefined> {
    if (this.locked || !this.session.active || this.job) return
    const job = this.job = {}
    const { captureFrame, maxDimension } = this.options
    const blob = await (captureFrame ? captureFrame(video) : captureVideoFrame(video, { maxDimension })).then(frame => frame, () => null)
    if (this.job !== job) return
    this.job = undefined
    if (!blob) {
      this.fileProblem = labels => labels.captureFailed
      return
    }
    this.session.stop()
    return this.keep(namedMediaFile(blob, 'photo', 'image/jpeg'), this.labels.photoCaptured)
  }

  /** Accepts a chosen file and stops the camera. */
  async choosePhoto(file: File): Promise<File | undefined> {
    if (this.locked) return
    this.session.stop()
    this.job = undefined
    this.deviceErrorReason = null
    if (mediaFileProblem(file, { accept: this.accept }) === 'type') return this.reject(labels => labels.invalidFile)
    const { maxDimension } = this.options
    if (!maxDimension) return this.keep(file, this.labels.photoUploaded)
    const job = this.job = {}
    this.status = this.labels.processing
    const result = await redrawPicture(file, { maxDimension })
    if (this.job !== job) return
    this.job = undefined
    return result.ok ? this.keep(result.file, this.labels.photoUploaded) : this.reject(labels => labels.invalidFile)
  }

  removePhoto(): null | undefined {
    if (this.locked || !this.view.hasPhoto) return
    this.job = undefined
    this.fileProblem = undefined
    this.srcRemoved = true
    this.status = this.labels.photoRemoved
    if (this.options.value === undefined) this.internalValue = null
    return null
  }

  /** The browser could not show the picture. The file is kept: another program may read it. */
  previewFailed(): void {
    this.unreadable = this.value ?? undefined
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.job = undefined
    this.session.stop()
    this.internalValue = this.options.defaultValue ?? null
    this.srcRemoved = false
    this.touched = false
    this.fileProblem = undefined
    this.deviceErrorReason = null
    this.status = ''
  }

  private reject(problem: (labels: CameraCaptureLabels) => string): undefined {
    this.fileProblem = problem
    this.status = ''
  }

  private keep(file: File, announcement: string): File | undefined {
    const { maxSize } = this.options
    if (maxSize !== undefined && file.size > maxSize) return this.reject(labels => labels.tooLarge(formatFileSize(maxSize)))
    this.fileProblem = undefined
    this.srcRemoved = true
    this.status = announcement
    if (this.options.value === undefined) this.internalValue = file
    return file
  }

  get view(): CameraCaptureView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const labels = this.labels
    const value = this.value
    const saved = value || this.srcRemoved ? '' : this.savedSrc
    const hasPhoto = value !== null || saved !== ''
    const cameraActive = this.session.active
    const cameraBusy = this.session.busy
    const unreadable = value !== null && this.unreadable === value
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const deviceError = this.deviceErrorReason ? describeCameraError(this.deviceErrorReason, labels) : ''
    const blocker = this.job ? labels.processing : ''
    const missing = required && !this.locked && !hasPhoto && !blocker ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    return {
      value,
      src: this.urls.urlOf(value ?? saved),
      hasPhoto,
      emptyText: unreadable ? value.name : labels.empty,
      showPreview: hasPhoto && !cameraActive && !unreadable,
      phase: cameraActive ? 'live' : cameraBusy ? 'opening' : hasPhoto ? 'captured' : 'idle',
      facingMode: this.facing,
      accept: this.accept,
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
      inputRequired: !!missing,
      blocker,
      locked: this.locked,
      cameraActive,
      cameraBusy,
      status: this.status,
    }
  }
}

export function syncCameraCapture(root: HTMLElement, view: CameraCaptureView, stream: MediaStream | null): void {
  const video = root.querySelector<HTMLVideoElement>('.camera-capture-video')
  if (video) video.dataset.facing = view.facingMode
  attachMediaStream(video, view.cameraActive ? stream : null)
  syncFileValidity(root.querySelector('.camera-capture-file'), view)
  keepFieldFocus(root, () => ['snap', 'open', 'retake', 'upload'].map(action => `.camera-capture-button[data-action="${action}"]`))
}

export interface CameraCaptureBinding {
  /** `null` after the photo was removed. */
  onValueChange(value: File | null): void
  render(): void
}

export function connectCameraCapture(
  root: HTMLElement,
  state: CameraCaptureState,
  binding: CameraCaptureBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const fileInput = () => root.querySelector<HTMLInputElement>('.camera-capture-file')

  const commit = (value?: File | null) => {
    if (signal.aborted) return
    syncCameraCapture(root, state.view, state.stream)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }
  const render = () => commit()
  const finish = (task: Promise<File | undefined | void>) => {
    commit()
    void task.then(value => commit(value ?? undefined))
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    // A native file input ignores `readonly`, so opening it must be stopped by hand.
    if (event.target === fileInput() && state.locked) event.preventDefault()
    const button = event.target.closest<HTMLElement>('.camera-capture-button')
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'open' || action === 'retake') {
      if (!state.view.cameraBusy) finish(state.openCamera(render))
    } else if (action === 'close') {
      state.closeCamera()
      commit()
    } else if (action === 'switch') {
      finish(state.switchCamera(render))
    } else if (action === 'snap') {
      const video = root.querySelector<HTMLVideoElement>('.camera-capture-video')
      if (video) finish(state.takePhoto(video))
    } else if (action === 'upload') {
      fileInput()?.click()
    } else if (action === 'remove') {
      commit(state.removePhoto())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const input = fileInput()
    if (!input || event.target !== input) return
    const file = input.files?.[0]
    // The field adds the file to the form itself, so choosing the same file again must count as a change.
    input.value = ''
    if (file) finish(state.choosePhoto(file))
  }, { signal })

  // `error` does not bubble.
  root.addEventListener('error', event => {
    if (!(event.target instanceof HTMLImageElement) || !event.target.classList.contains('camera-capture-preview')) return
    state.previewFailed()
    commit()
  }, { capture: true, signal })

  connectFormFile(root, signal, fileInput, () => state.formFile)
  connectPageLeave(signal, gone => {
    // The permission prompt itself can hide the page, so a hidden page stops only a camera that is on.
    if (!gone && !state.stream) return
    state.closeCamera()
    commit()
  })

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

  state.connect()
  // A file gets its address only now.
  if (state.value) commit()

  return () => {
    events.abort()
    state.disconnect()
    attachMediaStream(root.querySelector<HTMLVideoElement>('.camera-capture-video'), null)
  }
}
