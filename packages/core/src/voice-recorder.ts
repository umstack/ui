import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import {
  createMediaDeviceSession,
  isSafeMediaUrl,
  readBlobAsDataUrl,
} from './media-device.js'
import type { MediaDeviceError, MediaDeviceErrorReason, MediaDeviceProvider, MediaDeviceSession } from './media-device.js'
import type { ValidationBehavior } from './types.js'

export type VoiceRecorderVariant = 'flat' | 'bordered' | 'faded'
export type VoiceRecorderPhase = 'idle' | 'requesting' | 'recording' | 'paused' | 'recorded'

/** Minimal recorder interface so browsers use MediaRecorder and tests can inject a fake recorder. */
export interface VoiceRecorderEngine {
  readonly state: 'inactive' | 'recording' | 'paused'
  readonly mimeType?: string
  start(): void
  stop(): Promise<Blob | null>
  pause?(): void
  resume?(): void
  cancel?(): void
}

export type VoiceRecorderFactory = (stream: MediaStream, mimeType?: string) => VoiceRecorderEngine

export interface VoiceRecorderLabels {
  field: string
  record: string
  stop: string
  pause: string
  resume: string
  rerecord: string
  uploadAudio: string
  remove: string
  empty: string
  playbackLabel: string
  required: string
  invalidFile: string
  requesting: string
  recording: string
  paused: string
  recorded: string
  uploaded: string
  removed: string
  maxDurationReached: string
  errorInsecure: string
  errorDenied: string
  errorNotFound: string
  errorInUse: string
  errorUnsupported: string
  errorUnknown: string
}

export interface VoiceRecorderOptions {
  /** Audio data URL or safe audio URL, or empty when no voice note is attached. */
  value?: string
  defaultValue?: string
  /** Optional maximum recording length in seconds. Stops automatically when reached. */
  maxDuration?: number
  mimeType?: string
  accept?: string
  mediaProvider?: MediaDeviceProvider
  recorderFactory?: VoiceRecorderFactory
  labels?: Partial<VoiceRecorderLabels>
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

export interface VoiceRecorderView {
  value: string
  hasAudio: boolean
  phase: VoiceRecorderPhase
  durationSeconds: number
  formattedDuration: string
  maxDuration: number | undefined
  formattedMaxDuration: string
  canPause: boolean
  accept: string
  labels: VoiceRecorderLabels
  groupLabel: string | undefined
  groupLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  deviceError: string
  behavior: ValidationBehavior
  inputRequired: boolean
  locked: boolean
  recording: boolean
  paused: boolean
  busy: boolean
  status: string
}

const defaultLabels: VoiceRecorderLabels = {
  field: 'Voice note',
  record: 'Record voice note',
  stop: 'Stop',
  pause: 'Pause',
  resume: 'Resume',
  rerecord: 'Record again',
  uploadAudio: 'Upload audio',
  remove: 'Remove',
  empty: 'No voice note recorded. Record with a microphone or upload an audio file.',
  playbackLabel: 'Recorded voice note playback',
  required: 'Record or upload a voice note.',
  invalidFile: 'Choose a valid audio file.',
  requesting: 'Requesting microphone access…',
  recording: 'Recording started',
  paused: 'Recording paused',
  recorded: 'Voice note recorded',
  uploaded: 'Audio file selected',
  removed: 'Voice note removed',
  maxDurationReached: 'Maximum recording time reached',
  errorInsecure: 'Microphone access requires a secure (HTTPS) connection. Upload an audio file instead.',
  errorDenied: 'Microphone permission was denied. Allow access or upload an audio file instead.',
  errorNotFound: 'No microphone was found on this device. Upload an audio file instead.',
  errorInUse: 'The microphone is already in use by another app. Upload an audio file instead.',
  errorUnsupported: 'Audio recording is not available in this browser. Upload an audio file instead.',
  errorUnknown: 'Could not start recording. Upload an audio file instead.',
}

export function formatRecordingDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function describeMicrophoneError(reason: MediaDeviceErrorReason, labels: VoiceRecorderLabels): string {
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

export function createBrowserVoiceRecorder(stream: MediaStream, mimeType?: string): VoiceRecorderEngine | null {
  if (typeof MediaRecorder === 'undefined') return null
  const options: MediaRecorderOptions = {}
  if (mimeType && typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mimeType)) {
    options.mimeType = mimeType
  }
  const recorder = new MediaRecorder(stream, options)
  const chunks: BlobPart[] = []
  recorder.addEventListener('dataavailable', event => {
    if (event.data && event.data.size > 0) chunks.push(event.data)
  })
  return {
    get state() { return recorder.state },
    get mimeType() { return recorder.mimeType || mimeType || 'audio/webm' },
    start() { recorder.start() },
    pause() { if (recorder.state === 'recording') recorder.pause() },
    resume() { if (recorder.state === 'paused') recorder.resume() },
    cancel() {
      if (recorder.state !== 'inactive') {
        try { recorder.stop() } catch { /* ignore */ }
      }
      chunks.length = 0
    },
    stop() {
      return new Promise(resolve => {
        if (recorder.state === 'inactive') {
          resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null)
          return
        }
        recorder.addEventListener('stop', () => {
          resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null)
        }, { once: true })
        recorder.stop()
      })
    },
  }
}

export class VoiceRecorderState {
  noValidate = false
  private options: VoiceRecorderOptions
  private readonly id: string
  private readonly session: MediaDeviceSession
  private internalValue: string
  private lastRawValue: string
  private recorder: VoiceRecorderEngine | null = null
  private phaseState: VoiceRecorderPhase = 'idle'
  private elapsedSeconds = 0
  private touched = false
  private fileError = ''
  private deviceErrorReason: MediaDeviceErrorReason | null = null
  private status = ''

  constructor(id: string, options: VoiceRecorderOptions = {}) {
    this.id = id
    this.options = options
    this.session = createMediaDeviceSession()
    this.internalValue = this.sanitize(options.defaultValue)
    this.lastRawValue = this.rawValue
    this.phaseState = this.value ? 'recorded' : 'idle'
  }

  private sanitize(value: string | undefined): string {
    return value && isSafeMediaUrl(value, 'audio') ? value.trim() : ''
  }

  private get rawValue(): string { return this.options.value ?? this.internalValue }
  private get labels(): VoiceRecorderLabels { return { ...defaultLabels, ...this.options.labels } }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.sanitize(this.rawValue) }
  get phase(): VoiceRecorderPhase { return this.phaseState }
  get durationSeconds(): number { return this.elapsedSeconds }
  get maxDuration(): number | undefined {
    const max = this.options.maxDuration
    return max !== undefined && Number.isFinite(max) && max > 0 ? Math.floor(max) : undefined
  }

  sync(options: VoiceRecorderOptions): void {
    this.options = options
    if (this.locked && (this.phaseState === 'recording' || this.phaseState === 'paused' || this.phaseState === 'requesting')) {
      this.cancelRecording()
    }
    if (this.rawValue !== this.lastRawValue) {
      this.lastRawValue = this.rawValue
      if (this.phaseState !== 'recording' && this.phaseState !== 'paused' && this.phaseState !== 'requesting') {
        this.phaseState = this.value ? 'recorded' : 'idle'
      }
    }
  }

  setValue(value: string): void {
    this.internalValue = this.sanitize(value)
    this.lastRawValue = this.rawValue
    this.fileError = ''
    if (this.phaseState !== 'recording' && this.phaseState !== 'paused') {
      this.phaseState = this.value ? 'recorded' : 'idle'
    }
  }

  async startRecording(): Promise<MediaDeviceError | null> {
    if (this.locked) return null
    this.cancelRecording(false)
    this.fileError = ''
    this.deviceErrorReason = null
    this.phaseState = 'requesting'
    this.status = this.labels.requesting

    const result = await this.session.open(
      { audio: true, video: false },
      { provider: this.options.mediaProvider },
    )
    if (!result.ok) {
      this.phaseState = this.value ? 'recorded' : 'idle'
      if (result.error.reason !== 'aborted') {
        this.deviceErrorReason = result.error.reason
        this.status = describeMicrophoneError(result.error.reason, this.labels)
      }
      return result.error
    }

    const factory = this.options.recorderFactory
    const engine = factory
      ? factory(result.stream, this.options.mimeType)
      : createBrowserVoiceRecorder(result.stream, this.options.mimeType)

    if (!engine) {
      this.session.stop()
      this.phaseState = this.value ? 'recorded' : 'idle'
      this.deviceErrorReason = 'unsupported'
      this.status = this.labels.errorUnsupported
      return { reason: 'unsupported' }
    }

    try {
      this.recorder = engine
      this.elapsedSeconds = 0
      engine.start()
      this.phaseState = 'recording'
      this.status = this.labels.recording
      return null
    } catch {
      this.session.stop()
      this.recorder = null
      this.phaseState = this.value ? 'recorded' : 'idle'
      this.deviceErrorReason = 'unknown'
      this.status = this.labels.errorUnknown
      return { reason: 'unknown' }
    }
  }

  pauseRecording(): boolean {
    if (this.phaseState !== 'recording' || !this.recorder?.pause) return false
    this.recorder.pause()
    this.phaseState = 'paused'
    this.status = this.labels.paused
    return true
  }

  resumeRecording(): boolean {
    if (this.phaseState !== 'paused' || !this.recorder?.resume) return false
    this.recorder.resume()
    this.phaseState = 'recording'
    this.status = this.labels.recording
    return true
  }

  /** Advances the elapsed clock by 1 second. Returns true when `maxDuration` is reached. */
  tickSecond(): boolean {
    if (this.phaseState !== 'recording') return false
    this.elapsedSeconds += 1
    const max = this.maxDuration
    if (max !== undefined && this.elapsedSeconds >= max) {
      this.status = this.labels.maxDurationReached
      return true
    }
    return false
  }

  async stopRecording(signal?: AbortSignal): Promise<string | undefined> {
    const engine = this.recorder
    this.recorder = null
    if (!engine) {
      this.session.stop()
      this.phaseState = this.value ? 'recorded' : 'idle'
      return
    }
    let blob: Blob | null = null
    try {
      blob = await engine.stop()
    } finally {
      this.session.stop()
    }
    if (signal?.aborted || !blob) {
      this.phaseState = this.value ? 'recorded' : 'idle'
      return
    }
    const dataUrl = await readBlobAsDataUrl(blob, signal)
    if (signal?.aborted || !dataUrl || !isSafeMediaUrl(dataUrl, 'audio')) {
      this.phaseState = this.value ? 'recorded' : 'idle'
      return
    }
    return this.acceptAudio(dataUrl, 'recorded')
  }

  cancelRecording(announce = false): void {
    const engine = this.recorder
    this.recorder = null
    if (engine) {
      try { engine.cancel?.() } catch { /* ignore */ }
    }
    this.session.stop()
    this.phaseState = this.value ? 'recorded' : 'idle'
    if (announce) this.status = this.labels.removed
  }

  acceptAudio(dataUrl: string, source: 'recorded' | 'upload'): string | undefined {
    if (this.locked) return
    const safe = this.sanitize(dataUrl)
    if (!safe) {
      this.fileError = this.labels.invalidFile
      this.status = this.fileError
      return
    }
    this.fileError = ''
    this.deviceErrorReason = null
    this.phaseState = 'recorded'
    return this.commit(safe, source === 'recorded' ? this.labels.recorded : this.labels.uploaded)
  }

  setFileError(): void {
    this.fileError = this.labels.invalidFile
    this.status = this.fileError
  }

  removeAudio(): string | undefined {
    if (!this.value || this.locked) return
    this.cancelRecording(false)
    this.elapsedSeconds = 0
    this.fileError = ''
    this.phaseState = 'idle'
    return this.commit('', this.labels.removed)
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.cancelRecording(false)
    this.internalValue = this.sanitize(this.options.defaultValue)
    this.lastRawValue = this.rawValue
    this.elapsedSeconds = 0
    this.touched = false
    this.fileError = ''
    this.deviceErrorReason = null
    this.phaseState = this.value ? 'recorded' : 'idle'
    this.status = ''
  }

  dispose(): void {
    this.cancelRecording(false)
    this.session.dispose()
  }

  private commit(next: string, announcement: string): string | undefined {
    if (next === this.value) return
    if (this.options.value === undefined) {
      this.internalValue = this.lastRawValue = next
      this.phaseState = next ? 'recorded' : 'idle'
    }
    this.status = announcement
    return next
  }

  get view(): VoiceRecorderView {
    const {
      errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, accept,
    } = this.options
    const labels = this.labels
    const value = this.value
    const hasAudio = value.length > 0
    const recording = this.phaseState === 'recording'
    const paused = this.phaseState === 'paused'
    const busy = this.phaseState === 'requesting'
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const deviceError = this.deviceErrorReason ? describeMicrophoneError(this.deviceErrorReason, labels) : ''
    const missing = required && !this.locked && !hasAudio ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    const maxDuration = this.maxDuration
    return {
      value,
      hasAudio,
      phase: this.phaseState,
      durationSeconds: this.elapsedSeconds,
      formattedDuration: formatRecordingDuration(this.elapsedSeconds),
      maxDuration,
      formattedMaxDuration: maxDuration !== undefined ? formatRecordingDuration(maxDuration) : '',
      canPause: Boolean(this.recorder?.pause && this.recorder?.resume),
      accept: accept ?? 'audio/*',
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
      inputRequired: !!required && !hasAudio,
      locked: this.locked,
      recording,
      paused,
      busy,
      status: this.status,
    }
  }
}

export function syncVoiceRecorder(root: HTMLElement, view: VoiceRecorderView): void {
  const hidden = root.querySelector<HTMLInputElement>('.voice-recorder-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
}

export interface VoiceRecorderBinding {
  onValueChange(value: string): void
  render(): void
}

export function connectVoiceRecorder(
  root: HTMLElement,
  state: VoiceRecorderState,
  binding: VoiceRecorderBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  let timer: ReturnType<typeof setTimeout> | undefined

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  const commit = (value?: string) => {
    syncVoiceRecorder(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
  }

  const scheduleTick = () => {
    clearTimer()
    if (signal.aborted || state.phase !== 'recording') return
    timer = setTimeout(() => {
      timer = undefined
      if (signal.aborted || state.phase !== 'recording') return
      const reachedMax = state.tickSecond()
      commit()
      if (reachedMax) {
        void state.stopRecording(signal).then(value => {
          if (!signal.aborted) commit(value)
        })
      } else {
        scheduleTick()
      }
    }, 1000)
  }

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.voice-recorder-button') : null
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'record' || action === 'rerecord') {
      clearTimer()
      const pending = state.startRecording()
      commit()
      void pending.then(error => {
        if (signal.aborted) return
        commit()
        if (!error && state.phase === 'recording') scheduleTick()
      })
    } else if (action === 'pause') {
      if (state.pauseRecording()) {
        clearTimer()
        commit()
      }
    } else if (action === 'resume') {
      if (state.resumeRecording()) {
        commit()
        scheduleTick()
      }
    } else if (action === 'stop') {
      clearTimer()
      void state.stopRecording(signal).then(value => {
        if (!signal.aborted) commit(value)
      })
    } else if (action === 'upload') {
      root.querySelector<HTMLInputElement>('.voice-recorder-file')?.click()
    } else if (action === 'remove') {
      clearTimer()
      commit(state.removeAudio())
    }
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('voice-recorder-file')) return
    const file = target.files?.[0]
    target.value = ''
    if (!file || state.locked) return
    if (file.type && !file.type.startsWith('audio/')) {
      state.setFileError()
      commit()
      return
    }
    clearTimer()
    void readBlobAsDataUrl(file, signal).then(url => {
      if (signal.aborted) return
      if (!url) {
        state.setFileError()
        commit()
        return
      }
      commit(state.acceptAudio(url, 'upload'))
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
      clearTimer()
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
    clearTimer()
    events.abort()
    state.cancelRecording(false)
  }
}
