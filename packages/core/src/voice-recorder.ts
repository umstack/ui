import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { createMediaDeviceSession, safeFieldUrl } from './media-device.js'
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

export type VoiceRecorderVariant = 'flat' | 'bordered' | 'faded'
export type VoiceRecorderPhase = 'idle' | 'requesting' | 'recording' | 'paused' | 'saving' | 'recorded'

/** What the field needs from a recorder. The default wraps the browser's `MediaRecorder`. */
export interface VoiceRecorderEngine {
  start(): void
  /** Resolves to the recording, or `null` when nothing was recorded. */
  stop(): Promise<Blob | null>
  pause?(): void
  resume?(): void
  /** Stops without a result. */
  cancel?(): void
}

export type VoiceRecorderFactory = (stream: MediaStream, mimeType?: string) => VoiceRecorderEngine | null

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
  tooLarge: (limit: string) => string
  recordingFailed: string
  finishFirst: string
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
  /** The new voice note. Pass it back from `onValueChange` to control the field; `null` means there is no new one. */
  value?: File | null
  defaultValue?: File | null
  /** Address of a voice note that is already stored. Played until the person records, chooses or removes one. */
  src?: string
  /** Longest recording in seconds. It stops by itself there and keeps what was said. */
  maxDuration?: number
  /** Largest accepted file in bytes. */
  maxSize?: number
  /**
   * Wished recording type, used only when the browser can write it. Without it Chrome and Firefox usually
   * write WebM and Safari MP4, so a server must accept both.
   */
  mimeType?: string
  accept?: string
  /** Replaces the browser's microphone access, for tests and other runtimes. */
  mediaProvider?: MediaDeviceProvider
  recorderFactory?: VoiceRecorderFactory
  labels?: Partial<VoiceRecorderLabels>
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

export interface VoiceRecorderView {
  value: File | null
  /** Address of the sound to play, or empty. */
  src: string
  hasAudio: boolean
  phase: VoiceRecorderPhase
  /** The microphone was asked for or is in use, or the recording is being saved. */
  active: boolean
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
  /** Why the form cannot be sent yet, or empty. */
  blocker: string
  locked: boolean
  recording: boolean
  paused: boolean
  status: string
}

const voiceRecorderLabels = /* @__PURE__ */ labelTable<VoiceRecorderLabels>(({ t }) => ({
  field: t('voiceRecorder.field', 'Voice note'),
  record: t('voiceRecorder.record', 'Record voice note'),
  stop: t('voiceRecorder.stop', 'Stop'),
  pause: t('voiceRecorder.pause', 'Pause'),
  resume: t('voiceRecorder.resume', 'Resume'),
  rerecord: t('voiceRecorder.rerecord', 'Record again'),
  uploadAudio: t('voiceRecorder.uploadAudio', 'Upload audio'),
  remove: t('voiceRecorder.remove', 'Remove'),
  empty: t('voiceRecorder.empty', 'No voice note recorded. Record with a microphone or upload an audio file.'),
  playbackLabel: t('voiceRecorder.playbackLabel', 'Recorded voice note playback'),
  required: t('voiceRecorder.required', 'Record or upload a voice note.'),
  invalidFile: t('voiceRecorder.invalidFile', 'Choose a valid audio file.'),
  tooLarge: limit => t('voiceRecorder.tooLarge', 'The audio file is larger than {limit}. Choose a smaller one.', { limit }),
  recordingFailed: t('voiceRecorder.recordingFailed', 'Nothing was recorded. Try again or upload an audio file.'),
  finishFirst: t('voiceRecorder.finishFirst', 'Stop the recording first.'),
  requesting: t('voiceRecorder.requesting', 'Requesting microphone access…'),
  recording: t('voiceRecorder.recording', 'Recording…'),
  paused: t('voiceRecorder.paused', 'Recording paused'),
  recorded: t('voiceRecorder.recorded', 'Voice note recorded'),
  uploaded: t('voiceRecorder.uploaded', 'Audio file selected'),
  removed: t('voiceRecorder.removed', 'Voice note removed'),
  maxDurationReached: t('voiceRecorder.maxDurationReached', 'Maximum recording time reached'),
  errorInsecure: t('voiceRecorder.errorInsecure', 'Microphone access requires a secure (HTTPS) connection. Upload an audio file instead.'),
  errorDenied: t('voiceRecorder.errorDenied', 'Microphone permission was denied. Allow access or upload an audio file instead.'),
  errorNotFound: t('voiceRecorder.errorNotFound', 'No microphone was found on this device. Upload an audio file instead.'),
  errorInUse: t('voiceRecorder.errorInUse', 'The microphone is already in use by another app. Upload an audio file instead.'),
  errorUnsupported: t('voiceRecorder.errorUnsupported', 'Audio recording is not available in this browser. Upload an audio file instead.'),
  errorUnknown: t('voiceRecorder.errorUnknown', 'Could not start recording. Upload an audio file instead.'),
}))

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

/** Records with `MediaRecorder`. Returns `null` when this browser cannot record the stream. */
export function createBrowserVoiceRecorder(stream: MediaStream, mimeType?: string): VoiceRecorderEngine | null {
  if (typeof MediaRecorder === 'undefined') return null
  const supported = mimeType && MediaRecorder.isTypeSupported(mimeType) ? { mimeType } : {}
  const recorder = new MediaRecorder(stream, supported)
  let chunks: Blob[] = []
  recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data) })
  // The recorder also stops by itself when the microphone disappears; its data arrives before `stop`.
  const finished = new Promise<Blob | null>(resolve => {
    recorder.addEventListener('stop', () => {
      resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || chunks[0]!.type }) : null)
      chunks = []
    }, { once: true })
  })
  const end = () => { if (recorder.state !== 'inactive') recorder.stop() }
  return {
    start: () => recorder.start(),
    pause: () => { if (recorder.state === 'recording') recorder.pause() },
    resume: () => { if (recorder.state === 'paused') recorder.resume() },
    cancel: end,
    stop: () => {
      end()
      return finished
    },
  }
}

function startEngine(factory: VoiceRecorderFactory, stream: MediaStream, mimeType?: string): VoiceRecorderEngine | null {
  try {
    const engine = factory(stream, mimeType)
    engine?.start()
    return engine
  } catch {
    // NotSupportedError: this browser records, but not this stream.
    return null
  }
}

type ActivePhase = 'requesting' | 'recording' | 'paused' | 'saving'

export class VoiceRecorderState {
  noValidate = false
  private options: VoiceRecorderOptions
  private readonly id: string
  private readonly session: MediaDeviceSession = createMediaDeviceSession()
  private readonly urls = new ObjectUrlSlot()
  private internalValue: File | null
  /** The stored voice note was removed or replaced by the person. */
  private srcRemoved = false
  private engine: VoiceRecorderEngine | null = null
  private activePhase: ActivePhase | undefined
  /** Identity of the current recording. A cancelled one must not deliver its result later. */
  private run: object | undefined
  private recordedMs = 0
  private resumedAt: number | undefined
  private touched = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private fileProblem: ((labels: VoiceRecorderLabels) => string) | undefined
  private deviceErrorReason: MediaDeviceErrorReason | null = null
  private status = ''

  constructor(id: string, options: VoiceRecorderOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? null
  }

  private get fileError(): string { return this.fileProblem ? this.fileProblem(this.labels) : '' }
  private get labels(): VoiceRecorderLabels { return voiceRecorderLabels(this.options.labels, this.options.i18n) }
  private get accept(): string { return this.options.accept || 'audio/*' }
  private get savedSrc(): string {
    const src = this.options.src
    return safeFieldUrl(src, 'audio') ?? ''
  }
  private get hasAudio(): boolean { return this.value !== null || (!this.srcRemoved && this.savedSrc !== '') }

  get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  get value(): File | null { return (this.options.value !== undefined ? this.options.value : this.internalValue) ?? null }
  get phase(): VoiceRecorderPhase { return this.activePhase ?? (this.hasAudio ? 'recorded' : 'idle') }
  /** File for the form. An empty one says that a stored voice note was removed. */
  get formFile(): File | undefined {
    return this.value ?? (this.srcRemoved && this.savedSrc ? emptyFormFile() : undefined)
  }
  get maxDuration(): number | undefined {
    const max = this.options.maxDuration
    return max !== undefined && Number.isFinite(max) && max >= 1 ? Math.floor(max) : undefined
  }
  /** Time that was really recorded. Timers are late in busy or hidden pages, so it comes from the clock. */
  private get elapsedMs(): number {
    return this.recordedMs + (this.resumedAt === undefined ? 0 : performance.now() - this.resumedAt)
  }
  /** Milliseconds until the shown time changes. */
  get nextTickMs(): number { return Math.max(1, Math.ceil(1000 - this.elapsedMs % 1000)) }
  get limitReached(): boolean {
    const max = this.maxDuration
    return max !== undefined && this.elapsedMs >= max * 1000
  }

  connect(): void { this.urls.open() }

  disconnect(): void {
    this.cancelRecording()
    this.urls.close()
  }

  sync(options: VoiceRecorderOptions): void {
    if (options.src !== this.options.src) this.srcRemoved = false
    this.options = options
    if (this.locked) this.cancelRecording()
  }

  /** Replaces the uncontrolled voice note from code. */
  setValue(value: File | null): void {
    this.internalValue = value
    this.fileProblem = undefined
  }

  /** Asks for the microphone. Call it only from a press. `onEnded` runs when the microphone stops by itself. */
  async startRecording(onEnded?: () => void): Promise<void> {
    if (this.locked || this.activePhase) return
    const run = this.run = {}
    this.fileProblem = undefined
    this.deviceErrorReason = null
    this.recordedMs = 0
    this.resumedAt = undefined
    this.activePhase = 'requesting'
    this.status = this.labels.requesting
    const result = await this.session.open({ audio: true, video: false }, { provider: this.options.mediaProvider, onEnded })
    if (this.run !== run) return
    if (!result.ok) return this.failDevice(result.error.reason)
    const engine = startEngine(this.options.recorderFactory ?? createBrowserVoiceRecorder, result.stream, this.options.mimeType)
    if (!engine) return this.failDevice('unsupported')
    this.engine = engine
    this.resumedAt = performance.now()
    this.activePhase = 'recording'
    this.status = this.labels.recording
  }

  pauseRecording(): void {
    if (this.activePhase !== 'recording' || !this.engine?.pause) return
    this.engine.pause()
    this.stopClock()
    this.activePhase = 'paused'
    this.status = this.labels.paused
  }

  resumeRecording(): void {
    if (this.activePhase !== 'paused' || !this.engine?.resume) return
    this.engine.resume()
    this.resumedAt = performance.now()
    this.activePhase = 'recording'
    this.status = this.labels.recording
  }

  /** Ends the recording, releases the microphone and keeps the result. */
  async stopRecording(): Promise<File | undefined> {
    const { engine, run } = this
    if (this.activePhase === 'requesting') this.cancelRecording()
    if (!engine || this.activePhase === 'saving') return
    this.stopClock()
    const announcement = this.limitReached ? this.labels.maxDurationReached : this.labels.recorded
    this.activePhase = 'saving'
    const saved = engine.stop().then(result => result, () => null)
    // The recorder has everything it needs. The microphone must not stay on while the file is written.
    this.session.stop()
    const blob = await saved
    if (this.run !== run) return
    this.cancelRecording()
    if (!blob?.size) return this.reject(labels => labels.recordingFailed)
    return this.keep(namedMediaFile(blob, 'voice-note', 'audio/webm'), announcement)
  }

  /** Drops the current recording and releases the microphone. */
  cancelRecording(): void {
    if (!this.activePhase) return
    const { engine } = this
    this.engine = null
    this.run = undefined
    this.stopClock()
    if (this.activePhase !== 'saving') engine?.cancel?.()
    this.activePhase = undefined
    this.session.stop()
    this.status = ''
  }

  /** Accepts a chosen file. It replaces a recording that is still running. */
  chooseAudio(file: File): File | undefined {
    if (this.locked) return
    this.cancelRecording()
    this.deviceErrorReason = null
    if (mediaFileProblem(file, { accept: this.accept }) === 'type') return this.reject(labels => labels.invalidFile)
    return this.keep(file, this.labels.uploaded)
  }

  removeAudio(): null | undefined {
    if (this.locked || !this.hasAudio) return
    this.cancelRecording()
    this.recordedMs = 0
    this.fileProblem = undefined
    this.srcRemoved = true
    this.status = this.labels.removed
    if (this.options.value === undefined) this.internalValue = null
    return null
  }

  showValidation(): void { this.touched = true }

  reset(): void {
    this.cancelRecording()
    this.internalValue = this.options.defaultValue ?? null
    this.srcRemoved = false
    this.recordedMs = 0
    this.touched = false
    this.fileProblem = undefined
    this.deviceErrorReason = null
    this.status = ''
  }

  private stopClock(): void {
    this.recordedMs = this.elapsedMs
    this.resumedAt = undefined
  }

  private failDevice(reason: MediaDeviceErrorReason): void {
    this.cancelRecording()
    if (reason !== 'aborted') this.deviceErrorReason = reason
  }

  private reject(problem: (labels: VoiceRecorderLabels) => string): undefined {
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

  get view(): VoiceRecorderView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required } = this.options
    const labels = this.labels
    const { value, hasAudio, maxDuration, phase } = this
    const saved = value || this.srcRemoved ? '' : this.savedSrc
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const deviceError = this.deviceErrorReason ? describeMicrophoneError(this.deviceErrorReason, labels) : ''
    const blocker = this.activePhase ? labels.finishFirst : ''
    const missing = required && !this.locked && !hasAudio && !blocker ? labels.required : ''
    const error = errorMessage || this.fileError || (this.touched || behavior === 'aria' ? missing : '')
    const visibleLabel = !ariaLabelledby && !ariaLabel && !!label
    const seconds = Math.floor(this.elapsedMs / 1000)
    const durationSeconds = maxDuration === undefined ? seconds : Math.min(maxDuration, seconds)
    return {
      value,
      src: this.urls.urlOf(value ?? saved),
      hasAudio,
      phase,
      active: this.activePhase !== undefined,
      durationSeconds,
      formattedDuration: formatRecordingDuration(durationSeconds),
      maxDuration,
      formattedMaxDuration: maxDuration !== undefined ? formatRecordingDuration(maxDuration) : '',
      canPause: Boolean(this.engine?.pause && this.engine.resume),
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
      recording: phase === 'recording',
      paused: phase === 'paused',
      status: this.status,
    }
  }
}

export function syncVoiceRecorder(root: HTMLElement, view: VoiceRecorderView): void {
  syncFileValidity(root.querySelector('.voice-recorder-file'), view)
  keepFieldFocus(root, focused => {
    const order = focused.dataset.action === 'resume' ? ['pause'] : ['resume']
    return [...order, 'stop', 'rerecord', 'record', 'upload'].map(action => `.voice-recorder-button[data-action="${action}"]`)
  })
}

export interface VoiceRecorderBinding {
  /** `null` after the voice note was removed. */
  onValueChange(value: File | null): void
  render(): void
}

export function connectVoiceRecorder(
  root: HTMLElement,
  state: VoiceRecorderState,
  binding: VoiceRecorderBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const fileInput = () => root.querySelector<HTMLInputElement>('.voice-recorder-file')
  let timer: ReturnType<typeof setTimeout> | undefined

  const commit = (value?: File | null) => {
    if (signal.aborted) return
    syncVoiceRecorder(root, state.view)
    if (value !== undefined) binding.onValueChange(value)
    binding.render()
    schedule()
  }
  const finish = (task: Promise<File | undefined | void>) => {
    commit()
    void task.then(value => commit(value ?? undefined))
  }
  const stop = () => finish(state.stopRecording())

  function schedule() {
    clearTimeout(timer)
    if (state.phase !== 'recording') return
    timer = setTimeout(() => {
      if (state.phase === 'recording' && state.limitReached) stop()
      else commit()
    }, state.nextTickMs)
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    // A native file input ignores `readonly`, so opening it must be stopped by hand.
    if (event.target === fileInput() && state.locked) event.preventDefault()
    const button = event.target.closest<HTMLElement>('.voice-recorder-button')
    if (!button || state.locked) return
    const action = button.dataset.action
    if (action === 'record' || action === 'rerecord') finish(state.startRecording(stop))
    else if (action === 'stop') stop()
    else if (action === 'upload') fileInput()?.click()
    else if (action === 'remove') commit(state.removeAudio())
    else if (action === 'pause') {
      state.pauseRecording()
      commit()
    } else if (action === 'resume') {
      state.resumeRecording()
      commit()
    }
  }, { signal })

  root.addEventListener('change', event => {
    const input = fileInput()
    if (!input || event.target !== input) return
    const file = input.files?.[0]
    // The field adds the file to the form itself, so choosing the same file again must count as a change.
    input.value = ''
    if (file) commit(state.chooseAudio(file))
  }, { signal })

  connectFormFile(root, signal, fileInput, () => state.formFile)
  // Another tab may be open while someone talks, so only leaving the page ends a recording.
  connectPageLeave(signal, gone => {
    if (!gone) return
    state.cancelRecording()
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
    clearTimeout(timer)
    state.disconnect()
  }
}
