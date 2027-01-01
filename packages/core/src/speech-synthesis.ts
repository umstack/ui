import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'

export type SpeechStatus = 'unavailable' | 'idle' | 'speaking' | 'paused' | 'error'

export interface SpeechVoiceInfo {
  readonly name: string
  readonly lang: string
  readonly voiceURI: string
  readonly localService: boolean
  readonly default: boolean
}

export interface SpeechSynthesisOptions {
  /** BCP 47 language tag (for example `'uk-UA'`, `'uk'`, `'en-US'`). */
  lang?: string
  /** Optional preferred `voiceURI` to select when available. */
  voiceURI?: string
  /** Speech rate (0.1 to 10). Defaults to `1`. */
  rate?: number
  /** Speech pitch (0 to 2). Defaults to `1`. */
  pitch?: number
  /** Volume (0 to 1). Defaults to `1`. */
  volume?: number
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  /** Texts of the page's locale provider, for the message about a missing browser feature. */
  i18n?: I18nContextValue
}

export interface SpeechSpeakOptions {
  lang?: string
  voiceURI?: string
  rate?: number
  pitch?: number
  volume?: number
  /** Cancel any current speech before speaking. Defaults to `true`. */
  interrupt?: boolean
}

export interface SpeechSynthesisSnapshot {
  readonly available: boolean
  readonly status: SpeechStatus
  readonly voices: readonly SpeechVoiceInfo[]
  readonly matchingVoices: readonly SpeechVoiceInfo[]
  readonly selectedVoice: SpeechVoiceInfo | null
  readonly error: string | null
}

function normalizeLang(lang: string): string {
  return lang.trim().replaceAll('_', '-').toLowerCase()
}

function primarySubtag(lang: string): string {
  return normalizeLang(lang).split('-')[0] ?? ''
}

function toVoiceInfo(voice: SpeechSynthesisVoice): SpeechVoiceInfo {
  return {
    name: voice.name,
    lang: voice.lang,
    voiceURI: voice.voiceURI,
    localService: Boolean(voice.localService),
    default: Boolean(voice.default),
  }
}

/**
 * Filter voices matching a BCP 47 language tag (exact tag first, then primary subtag).
 */
export function matchVoicesForLanguage<T extends Pick<SpeechVoiceInfo, 'lang' | 'default' | 'localService'>>(
  voices: readonly T[],
  lang?: string,
): T[] {
  if (!lang || !lang.trim()) return [...voices]
  const target = normalizeLang(lang)
  const primary = primarySubtag(target)
  const exact: T[] = []
  const byPrimary: T[] = []

  for (const voice of voices) {
    const normalized = normalizeLang(voice.lang)
    if (normalized === target) exact.push(voice)
    else if (primarySubtag(normalized) === primary) byPrimary.push(voice)
  }

  const score = (voice: T) => (voice.default ? 2 : 0) + (voice.localService ? 1 : 0)
  exact.sort((a, b) => score(b) - score(a))
  byPrimary.sort((a, b) => score(b) - score(a))
  return [...exact, ...byPrimary]
}

/**
 * Choose the best voice for a language (or preferred `voiceURI`), returning `null`
 * instead of silently falling back to a mismatched language when `lang` is specified.
 */
export function selectVoiceForLanguage<T extends SpeechVoiceInfo>(
  voices: readonly T[],
  lang?: string,
  preferredVoiceURI?: string,
): T | null {
  if (preferredVoiceURI) {
    const explicit = voices.find(voice => voice.voiceURI === preferredVoiceURI)
    if (explicit) return explicit
  }
  const matching = matchVoicesForLanguage(voices, lang)
  return matching[0] ?? null
}

function getSpeechSynthesis(): SpeechSynthesis | null {
  if (typeof window === 'undefined') return null
  if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance !== 'function') {
    return null
  }
  return window.speechSynthesis
}

/**
 * Web Speech Synthesis controller with language-aware voice selection,
 * async `voiceschanged` tracking, clear `'unavailable'` status, and unmount cleanup.
 */
export class SpeechSynthesisController {
  private lang: string | undefined
  private preferredVoiceURI: string | undefined
  /** Last values from options. Frameworks repeat them on every render; only a change replaces `setLang`/`setVoice`. */
  private optionLang: string | undefined
  private optionVoiceURI: string | undefined
  private rate: number
  private pitch: number
  private volume: number
  private onStart: (() => void) | undefined
  private onEnd: (() => void) | undefined
  private onError: ((error: string) => void) | undefined
  private readonly synth: SpeechSynthesis | null
  private nativeVoices: SpeechSynthesisVoice[] = []
  private status: SpeechStatus
  private error: string | null = null
  private activeUtterance: SpeechSynthesisUtterance | null = null
  private voicesBound = false
  private disposed = false
  private readonly listeners = new Set<() => void>()
  private snapshot: SpeechSynthesisSnapshot

  private i18n: I18nContextValue | undefined

  constructor(options: SpeechSynthesisOptions = {}) {
    this.i18n = options.i18n
    this.lang = options.lang
    this.preferredVoiceURI = options.voiceURI
    this.optionLang = options.lang
    this.optionVoiceURI = options.voiceURI
    this.rate = options.rate ?? 1
    this.pitch = options.pitch ?? 1
    this.volume = options.volume ?? 1
    this.onStart = options.onStart
    this.onEnd = options.onEnd
    this.onError = options.onError
    this.synth = getSpeechSynthesis()
    this.status = this.synth ? 'idle' : 'unavailable'

    if (this.synth) {
      this.refreshVoices(false)
      if (typeof this.synth.addEventListener === 'function') {
        this.synth.addEventListener('voiceschanged', this.handleVoicesChanged)
        this.voicesBound = true
      }
    }

    this.snapshot = this.buildSnapshot()
  }

  private buildSnapshot(): SpeechSynthesisSnapshot {
    const available = this.synth !== null
    const voices = this.nativeVoices.map(toVoiceInfo)
    const matchingVoices = matchVoicesForLanguage(voices, this.lang)
    const selectedVoice = selectVoiceForLanguage(voices, this.lang, this.preferredVoiceURI)
    return {
      available,
      status: available ? this.status : 'unavailable',
      voices,
      matchingVoices,
      selectedVoice,
      error: this.error,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) listener()
  }

  private readonly handleVoicesChanged = (): void => {
    if (this.disposed) return
    this.refreshVoices(true)
  }

  private refreshVoices(notify: boolean): void {
    if (!this.synth) return
    try {
      this.nativeVoices = Array.from(this.synth.getVoices())
    } catch {
      this.nativeVoices = []
    }
    if (notify) this.emit()
  }

  setOptions(options: SpeechSynthesisOptions): void {
    const langChanged = options.lang !== this.optionLang
    const voiceChanged = options.voiceURI !== this.optionVoiceURI
    if (langChanged) this.lang = this.optionLang = options.lang
    if (voiceChanged) this.preferredVoiceURI = this.optionVoiceURI = options.voiceURI
    if (options.rate !== undefined) this.rate = options.rate
    if (options.pitch !== undefined) this.pitch = options.pitch
    if (options.volume !== undefined) this.volume = options.volume
    this.onStart = options.onStart
    this.onEnd = options.onEnd
    this.onError = options.onError
    this.setI18n(options.i18n)
    if ((langChanged || voiceChanged) && !this.disposed) this.emit()
  }

  setLang(lang: string | undefined): void {
    if (this.lang === lang) return
    this.lang = lang
    if (!this.disposed) this.emit()
  }

  setVoice(voiceURI: string | undefined): void {
    if (this.preferredVoiceURI === voiceURI) return
    this.preferredVoiceURI = voiceURI
    if (!this.disposed) this.emit()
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
    return t('speech.synthesisUnsupported', 'Speech synthesis is not available in this browser. Try another browser.')
  }

  getSnapshot(): SpeechSynthesisSnapshot {
    return this.snapshot
  }

  speak(text: string, options: SpeechSpeakOptions = {}): boolean {
    if (this.disposed) return false
    if (!this.synth) {
      this.status = 'unavailable'
      this.error = this.unsupportedText
      this.emit()
      this.onError?.(this.error)
      return false
    }

    const trimmed = text.trim()
    if (!trimmed) return false

    if (options.interrupt !== false) {
      this.synth.cancel()
      // The pause belongs to the page, not to the text: without this the new text stays silent.
      this.synth.resume()
    }

    // Refresh voices in case the browser populated them lazily without firing voiceschanged.
    if (this.nativeVoices.length === 0) {
      this.refreshVoices(false)
    }

    const targetLang = options.lang ?? this.lang
    const targetVoiceURI = options.voiceURI ?? this.preferredVoiceURI
    const voiceInfos = this.nativeVoices.map(toVoiceInfo)
    const chosenInfo = selectVoiceForLanguage(voiceInfos, targetLang, targetVoiceURI)
    const chosenNative = chosenInfo
      ? this.nativeVoices.find(voice => voice.voiceURI === chosenInfo.voiceURI) ?? null
      : null

    const utterance = new SpeechSynthesisUtterance(trimmed)
    if (targetLang) utterance.lang = targetLang
    if (chosenNative) utterance.voice = chosenNative
    utterance.rate = options.rate ?? this.rate
    utterance.pitch = options.pitch ?? this.pitch
    utterance.volume = options.volume ?? this.volume

    this.activeUtterance = utterance
    this.error = null
    this.status = 'speaking'
    this.emit()

    utterance.onstart = () => {
      if (this.disposed || this.activeUtterance !== utterance) return
      this.status = 'speaking'
      this.emit()
      this.onStart?.()
    }
    utterance.onend = () => {
      if (this.disposed || this.activeUtterance !== utterance) return
      this.activeUtterance = null
      this.status = 'idle'
      this.emit()
      this.onEnd?.()
    }
    utterance.onpause = () => {
      if (this.disposed || this.activeUtterance !== utterance) return
      this.status = 'paused'
      this.emit()
    }
    utterance.onresume = () => {
      if (this.disposed || this.activeUtterance !== utterance) return
      this.status = 'speaking'
      this.emit()
    }
    utterance.onerror = (event) => {
      if (this.disposed || this.activeUtterance !== utterance) return
      this.activeUtterance = null
      const code = (event as SpeechSynthesisErrorEvent).error || 'speech-error'
      if (code === 'canceled' || code === 'interrupted') {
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

    this.synth.speak(utterance)
    return true
  }

  pause(): void {
    if (this.disposed || !this.synth || this.status !== 'speaking') return
    this.synth.pause()
    this.status = 'paused'
    this.emit()
  }

  resume(): void {
    if (this.disposed || !this.synth || this.status !== 'paused') return
    this.synth.resume()
    this.status = 'speaking'
    this.emit()
  }

  cancel(): void {
    if (this.disposed || !this.synth) return
    this.activeUtterance = null
    this.synth.cancel()
    if (this.status !== 'idle') {
      this.status = 'idle'
      this.error = null
      this.emit()
    }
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
    // The speech queue is shared by the page: stop only our own text.
    const wasSpeaking = this.activeUtterance !== null
    this.activeUtterance = null
    if (this.synth) {
      if (this.voicesBound && typeof this.synth.removeEventListener === 'function') {
        this.synth.removeEventListener('voiceschanged', this.handleVoicesChanged)
        this.voicesBound = false
      }
      if (wasSpeaking) {
        this.synth.cancel()
        this.synth.resume()
      }
    }
    this.listeners.clear()
  }
}

export function createSpeechSynthesis(options?: SpeechSynthesisOptions): SpeechSynthesisController {
  return new SpeechSynthesisController(options)
}
