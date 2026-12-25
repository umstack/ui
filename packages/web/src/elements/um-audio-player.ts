import { AudioPlayerController } from '@umstack/core'
import type { AudioMarker, AudioPlayerLabels, AudioPlayerOptions } from '@umstack/core'
import '@umstack/core/css/audio-player'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { AudioMarker, AudioPlayerLabels, AudioPlayerOptions } from '@umstack/core'

function parseNum(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function parseBoolAttr(el: HTMLElement, name: string): boolean | undefined {
  if (!el.hasAttribute(name)) return undefined
  return el.getAttribute(name) !== 'false'
}

/**
 * Audio player with playback speed control and clickable time marks.
 * Fires `um-play-change`, `um-time-change`, `um-playback-rate-change`,
 * `um-muted-change`, `um-marker-select`, and `um-error`.
 */
export class UmAudioPlayer extends HTMLElement {
  static observedAttributes = [
    'src', 'title', 'subtitle', 'label', 'duration', 'playback-rate', 'default-playback-rate',
    'playback-rates', 'markers', 'current-time', 'preload', 'loop', 'muted', 'default-muted', 'skip-seconds',
  ]

  private _markers: readonly AudioMarker[] | undefined
  private _playbackRates: readonly number[] | undefined
  private _playbackRate: number | undefined
  private _currentTime: number | undefined
  private _muted: boolean | undefined
  private _labels: Partial<AudioPlayerLabels> | undefined
  private root: HTMLElement | undefined
  private controller: AudioPlayerController | undefined
  private stopI18n: (() => void) | undefined

  get markers(): readonly AudioMarker[] {
    if (this._markers !== undefined) return this._markers
    const raw = this.getAttribute('markers')
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch { return [] }
  }
  set markers(v: readonly AudioMarker[]) { this._markers = v; this.controller?.sync() }

  get playbackRates(): readonly number[] | undefined {
    if (this._playbackRates !== undefined) return this._playbackRates
    const raw = this.getAttribute('playback-rates')
    if (!raw) return undefined
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : undefined
    } catch { return undefined }
  }
  set playbackRates(v: readonly number[] | undefined) { this._playbackRates = v; this.controller?.sync() }

  get playbackRate(): number | undefined { return this._playbackRate !== undefined ? this._playbackRate : parseNum(this.getAttribute('playback-rate')) }
  set playbackRate(v: number | undefined) { this._playbackRate = v; this.controller?.sync() }

  get currentTime(): number | undefined { return this._currentTime !== undefined ? this._currentTime : parseNum(this.getAttribute('current-time')) }
  set currentTime(v: number | undefined) { this._currentTime = v; this.controller?.sync() }

  get muted(): boolean | undefined { return this._muted !== undefined ? this._muted : parseBoolAttr(this, 'muted') }
  set muted(v: boolean | undefined) { this._muted = v; this.controller?.sync() }

  get labels(): Partial<AudioPlayerLabels> | undefined { return this._labels }
  set labels(v: Partial<AudioPlayerLabels> | undefined) { this._labels = v; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['markers', 'playbackRates', 'playbackRate', 'currentTime', 'muted', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'audio-player'
      this.append(this.root)
      this.controller = new AudioPlayerController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string) {
    if (name === 'markers') this._markers = undefined
    else if (name === 'playback-rates') this._playbackRates = undefined
    else if (name === 'playback-rate') this._playbackRate = undefined
    else if (name === 'current-time') this._currentTime = undefined
    else if (name === 'muted') this._muted = undefined
    this.controller?.sync()
  }

  private options(): AudioPlayerOptions {
    const preloadAttr = this.getAttribute('preload')
    const preload = preloadAttr === 'none' || preloadAttr === 'metadata' || preloadAttr === 'auto' ? preloadAttr : undefined
    return {
      src: this.getAttribute('src') ?? '',
      title: this.getAttribute('title') ?? undefined,
      subtitle: this.getAttribute('subtitle') ?? undefined,
      label: this.getAttribute('label') ?? undefined,
      duration: parseNum(this.getAttribute('duration')),
      playbackRate: this.playbackRate,
      defaultPlaybackRate: parseNum(this.getAttribute('default-playback-rate')),
      playbackRates: this.playbackRates,
      markers: this.markers,
      currentTime: this.currentTime,
      preload,
      loop: this.hasAttribute('loop'),
      muted: this.muted,
      defaultMuted: parseBoolAttr(this, 'default-muted'),
      skipSeconds: parseNum(this.getAttribute('skip-seconds')),
      labels: this._labels,
      i18n: getElementI18n(this),
      onPlayChange: playing => this.emit('um-play-change', { playing }),
      onTimeChange: time => this.emit('um-time-change', { time }),
      onPlaybackRateChange: rate => this.emit('um-playback-rate-change', { rate }),
      onMutedChange: muted => this.emit('um-muted-change', { muted }),
      onMarkerSelect: (marker, index) => this.emit('um-marker-select', { marker, index }),
      onError: message => this.emit('um-error', { message }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
