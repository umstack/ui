import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'

export type DictationStatus = 'unavailable' | 'idle' | 'consent-required' | 'listening' | 'error'
export type DictationProcessingLocation = 'on-device' | 'cloud' | 'unknown'

export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string
  readonly confidence?: number
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean
  readonly length: number
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number
  readonly results: ArrayLike<SpeechRecognitionResultLike>
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string
  readonly message?: string
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string
  continuous: boolean
  interimResults: boolean
  processLocally?: boolean
  start(): void
  stop(): void
  abort(): void
  onstart: ((event: Event) => void) | null
  onend: ((event: Event) => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
}

export interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionLike
  available?: (options: { langs: string[]; processLocally?: boolean }) => Promise<string>
}

export interface DictationOptions {
  /** BCP 47 language tag (for example `'uk-UA'`, `'en-US'`). */
  lang?: string
  /** Keep listening across pauses. Defaults to `false`. */
  continuous?: boolean
  /** Emit interim partial transcripts while speaking. Defaults to `true`. */
  interimResults?: boolean
  /** Require on-device processing and refuse cloud speech recognition if unavailable. Defaults to `false`. */
  onDeviceOnly?: boolean
  /**
   * Explicitly confirm that the user has been told audio may be sent to a browser
   * speech service when recognition is not guaranteed on-device. Defaults to `false`.
   */
  disclosureAcknowledged?: boolean
  onTranscript?: (transcript: string, isFinal: boolean) => void
  onDisclosureRequired?: (location: DictationProcessingLocation) => void
  onError?: (error: string) => void
  /** Texts of the page's locale provider, for the message about a missing browser feature. */
  i18n?: I18nContextValue
}

export interface DictationStartOptions {
  /** Acknowledge the audio-disclosure notice for this and subsequent runs. */
  disclosureAcknowledged?: boolean
}

export interface DictationSnapshot {
  readonly supported: boolean
  readonly status: DictationStatus
  readonly listening: boolean
  /** Where the browser processes audio: `'on-device'`, `'cloud'`, or `'unknown'`. */
  readonly processingLocation: DictationProcessingLocation
  /** True only when recognition is confirmed to run on-device. */
  readonly onDevice: boolean
  /** True whenever recognition is not confirmed on-device and requires explicit user notice before sending audio. */
  readonly requiresDisclosure: boolean
  readonly disclosureAcknowledged: boolean
  readonly transcript: string
  readonly interimTranscript: string
  readonly error: string | null
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null
  const win = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructorLike
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike
  }
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null
}

/** The language the browser itself would use, so that the availability check and the recording agree. */
function resolveLanguage(lang: string | undefined): string {
  if (lang) return lang
  return (typeof document !== 'undefined' && document.documentElement.lang) ||
    (typeof navigator !== 'undefined' && navigator.language) || 'en-US'
}

function detectInitialLocation(ctor: SpeechRecognitionConstructorLike | null): DictationProcessingLocation {
  if (!ctor) return 'unknown'
  try {
    const probe = new ctor()
    if ('processLocally' in probe) {
      return probe.processLocally === true ? 'on-device' : 'cloud'
    }
  } catch {
    return 'unknown'
  }
  // Standard Chromium / WebKit SpeechRecognition sends audio to the browser vendor's speech service.
  return 'cloud'
}

/**
 * Speech-to-text dictation controller with explicit privacy guarantees:
 * - Exposes whether recognition runs on-device (`onDevice`, `processingLocation`).
 * - Never starts audio capture when recognition is not confirmed on-device unless
 *   the user has acknowledged disclosure (`acknowledgeDisclosure()` or `disclosureAcknowledged: true`).
 * - Supports `onDeviceOnly` to refuse cloud recognition completely.
 * - Opens the microphone only from `start()` during a click, tap or key press.
 */
export class DictationController {
  private lang: string | undefined
  private continuous: boolean
  private interimResults: boolean
  private onDeviceOnly: boolean
  private disclosureAcknowledged: boolean
  /** Last values from options. Frameworks repeat them on every render; only a change replaces the person's choice. */
  private optionLang: string | undefined
  private optionDisclosure: boolean | undefined
  private onTranscript: ((transcript: string, isFinal: boolean) => void) | undefined
  private onDisclosureRequired: ((location: DictationProcessingLocation) => void) | undefined
  private onError: ((error: string) => void) | undefined

  private readonly ctor: SpeechRecognitionConstructorLike | null
  private recognition: SpeechRecognitionLike | null = null
  private probe = 0
  /** Where the next recording would be processed. */
  private processingLocation: DictationProcessingLocation
  /** Where the current recording is processed; a later check must not change it. */
  private recordingLocation: DictationProcessingLocation = 'unknown'
  private status: DictationStatus
  private transcript = ''
  private interimTranscript = ''
  private error: string | null = null
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: DictationSnapshot

  private i18n: I18nContextValue | undefined

  constructor(options: DictationOptions = {}) {
    this.i18n = options.i18n
    this.lang = options.lang
    this.continuous = Boolean(options.continuous)
    this.interimResults = options.interimResults ?? true
    this.onDeviceOnly = Boolean(options.onDeviceOnly)
    this.disclosureAcknowledged = Boolean(options.disclosureAcknowledged)
    this.optionLang = options.lang
    this.optionDisclosure = options.disclosureAcknowledged
    this.onTranscript = options.onTranscript
    this.onDisclosureRequired = options.onDisclosureRequired
    this.onError = options.onError

    this.ctor = getSpeechRecognitionCtor()
    this.processingLocation = detectInitialLocation(this.ctor)
    this.status = this.ctor ? 'idle' : 'unavailable'
    this.snapshot = this.buildSnapshot()

    void this.probeOnDeviceAvailability()
  }

  private async probeOnDeviceAvailability(): Promise<void> {
    if (!this.ctor?.available || this.disposed) return
    const probe = ++this.probe
    let availability: string
    try {
      availability = await this.ctor.available({ langs: [resolveLanguage(this.lang)], processLocally: true })
    } catch {
      // Keep honest non-on-device classification if capability probing fails.
      return
    }
    if (this.disposed || probe !== this.probe || availability !== 'available') return
    this.processingLocation = 'on-device'
    if (this.status === 'consent-required' || this.error === 'on-device-unavailable') {
      this.status = 'idle'
      this.error = null
    }
    this.emit()
  }

  /** An answer about one language says nothing about another: assume the cloud until it is checked. */
  private changeLang(lang: string | undefined): void {
    this.lang = lang
    if (this.ctor?.available) this.processingLocation = detectInitialLocation(this.ctor)
    void this.probeOnDeviceAvailability()
  }

  private buildSnapshot(): DictationSnapshot {
    const supported = this.ctor !== null
    const processingLocation = this.recognition ? this.recordingLocation : this.processingLocation
    const onDevice = processingLocation === 'on-device'
    const requiresDisclosure = supported && !onDevice
    return {
      supported,
      status: supported ? this.status : 'unavailable',
      listening: this.status === 'listening',
      processingLocation,
      onDevice,
      requiresDisclosure,
      disclosureAcknowledged: this.disclosureAcknowledged,
      transcript: this.transcript,
      interimTranscript: this.interimTranscript,
      error: this.error,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) listener()
  }

  setOptions(options: DictationOptions): void {
    const langChanged = options.lang !== this.optionLang
    const disclosureChanged = options.disclosureAcknowledged !== this.optionDisclosure
    this.optionLang = options.lang
    this.optionDisclosure = options.disclosureAcknowledged
    if (options.continuous !== undefined) this.continuous = Boolean(options.continuous)
    if (options.interimResults !== undefined) this.interimResults = options.interimResults
    if (options.onDeviceOnly !== undefined) this.onDeviceOnly = Boolean(options.onDeviceOnly)
    this.onTranscript = options.onTranscript
    this.onDisclosureRequired = options.onDisclosureRequired
    this.onError = options.onError
    this.setI18n(options.i18n)
    if (this.disposed) return
    if (this.onDeviceOnly) this.abortCloudRecording()
    if (langChanged) this.changeLang(options.lang)
    if (disclosureChanged && options.disclosureAcknowledged) this.acknowledgeDisclosure()
    else if (disclosureChanged) this.revokeDisclosure()
    else if (langChanged) this.emit()
  }

  setLang(lang: string | undefined): void {
    if (this.lang === lang) return
    if (this.disposed) return
    this.changeLang(lang)
    this.emit()
  }

  /** Record that the user was shown and accepted the audio-processing notice. */
  acknowledgeDisclosure(): void {
    if (this.disposed) return
    this.disclosureAcknowledged = true
    if (this.status === 'consent-required') {
      this.status = 'idle'
      this.error = null
    }
    this.emit()
  }

  /** Revoke disclosure acknowledgement and stop listening if cloud recognition is active. */
  revokeDisclosure(): void {
    if (this.disposed) return
    this.disclosureAcknowledged = false
    if (!this.abortCloudRecording()) this.emit()
  }

  private abortCloudRecording(): boolean {
    if (!this.recognition || this.recordingLocation === 'on-device') return false
    this.abort()
    return true
  }

  /** Change the language of the texts this controller writes itself. */
  setI18n(i18n: I18nContextValue | undefined): void {
    if (i18n === this.i18n) return
    const shown = this.error === this.unsupportedText
    this.i18n = i18n
    if (!shown || this.disposed) return
    this.error = this.unsupportedText
    this.emit()
  }

  private get unsupportedText(): string {
    const { t } = this.i18n ?? englishI18n
    return t('speech.dictationUnsupported', 'Speech recognition is not supported on this device. Type the text instead.')
  }

  getSnapshot(): DictationSnapshot {
    return this.snapshot
  }

  /**
   * Start dictation if supported and privacy requirements are met.
   * Returns `false` without opening the microphone if disclosure is still required
   * or `onDeviceOnly` cannot be satisfied. Call it from a click, tap or key press.
   */
  start(options: DictationStartOptions = {}): boolean {
    if (this.disposed) return false
    if (!this.ctor) {
      this.status = 'unavailable'
      this.error = this.unsupportedText
      this.emit()
      this.onError?.(this.error)
      return false
    }

    if (options.disclosureAcknowledged) {
      this.disclosureAcknowledged = true
    }

    if (this.status === 'listening') return true

    const onDevice = this.processingLocation === 'on-device'
    if (this.onDeviceOnly && !onDevice) {
      this.status = 'unavailable'
      this.error = 'on-device-unavailable'
      this.emit()
      this.onError?.('on-device-unavailable')
      return false
    }

    // Never send audio without telling the user first.
    if (!onDevice && !this.disclosureAcknowledged) {
      this.status = 'consent-required'
      this.error = 'disclosure-required'
      this.emit()
      this.onDisclosureRequired?.(this.processingLocation)
      return false
    }

    if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive === false) {
      this.status = 'error'
      this.error = 'user-action-required'
      this.emit()
      this.onError?.(this.error)
      return false
    }

    // The previous recording may still be delivering its last words after `stop()`.
    this.release()

    try {
      const recognition = new this.ctor()
      recognition.continuous = this.continuous
      recognition.interimResults = this.interimResults
      recognition.lang = resolveLanguage(this.lang)
      if (onDevice) recognition.processLocally = true

      this.recognition = recognition
      this.recordingLocation = this.processingLocation
      this.error = null
      this.interimTranscript = ''

      recognition.onresult = (event) => {
        if (this.disposed || this.recognition !== recognition) return
        let addedFinal = ''
        let interim = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const text = result?.[0]?.transcript ?? ''
          if (!result || !text) continue
          if (result.isFinal) addedFinal += text
          else interim += text
        }
        if (addedFinal) {
          this.transcript = this.transcript ? `${this.transcript} ${addedFinal.trim()}`.trim() : addedFinal.trim()
        }
        this.interimTranscript = interim.trim()
        this.emit()
        if (addedFinal) this.onTranscript?.(this.transcript, true)
        else if (this.interimTranscript) this.onTranscript?.(this.interimTranscript, false)
      }

      recognition.onerror = (event) => {
        if (this.disposed || this.recognition !== recognition) return
        const code = event.error || 'recognition-error'
        this.recognition = null
        this.interimTranscript = ''
        if (code === 'aborted' || this.status !== 'listening') {
          this.status = 'idle'
          this.error = null
          this.emit()
          return
        }
        this.status = 'error'
        this.error = code
        this.emit()
        this.onError?.(code)
      }

      recognition.onend = () => {
        if (this.disposed || this.recognition !== recognition) return
        this.recognition = null
        this.interimTranscript = ''
        if (this.status === 'listening') this.status = 'idle'
        this.emit()
      }

      this.status = 'listening'
      this.emit()
      recognition.start()
      return true
    } catch (error) {
      this.recognition = null
      this.status = 'error'
      this.error = error instanceof Error ? error.message : 'recognition-start-failed'
      this.emit()
      this.onError?.(this.error)
      return false
    }
  }

  /** Close the microphone. The browser may still deliver the last words, so results stay connected. */
  stop(): void {
    if (this.disposed || !this.recognition || this.status !== 'listening') return
    this.status = 'idle'
    this.recognition.stop()
    this.emit()
  }

  /** Close the microphone and drop words that were not final yet. */
  abort(): void {
    if (this.disposed || !this.recognition) return
    this.release()
    this.interimTranscript = ''
    if (this.status === 'listening') this.status = 'idle'
    this.emit()
  }

  private release(): void {
    const current = this.recognition
    if (!current) return
    this.recognition = null
    current.onend = null
    current.onresult = null
    current.onerror = null
    current.abort()
  }

  reset(): void {
    if (this.disposed) return
    this.transcript = ''
    this.interimTranscript = ''
    this.error = null
    if (this.status === 'error') this.status = 'idle'
    this.emit()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.release()
    this.listeners.clear()
  }
}

export function createDictation(options?: DictationOptions): DictationController {
  return new DictationController(options)
}
