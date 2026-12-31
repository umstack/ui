import { VideoPlayerController } from '@umstack/core'
import type { VideoCaptionTrack, VideoPlayerLabels, VideoPlayerOptions } from '@umstack/core'
import '@umstack/core/css/video-player'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type { VideoCaptionTrack, VideoPlayerLabels, VideoPlayerOptions } from '@umstack/core'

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
 * Video player with WebVTT caption tracks, language switcher, transcript, speed, picture in picture, and fullscreen.
 * Fires `um-play-change`, `um-time-change`, `um-captions-change`, `um-playback-rate-change`,
 * `um-muted-change`, `um-fullscreen-change`, and `um-error`.
 */
export class UmVideoPlayer extends HTMLElement {
  static observedAttributes = [
    'src', 'poster', 'title', 'label', 'tracks', 'captions-enabled', 'default-captions-enabled',
    'active-track', 'default-active-track', 'duration', 'playback-rate', 'default-playback-rate',
    'playback-rates', 'preload', 'loop', 'muted', 'default-muted', 'crossorigin', 'plays-inline', 'show-transcript',
  ]

  private _tracks: readonly VideoCaptionTrack[] | undefined
  private _captionsEnabled: boolean | undefined
  private _activeTrack: string | undefined
  private _playbackRates: readonly number[] | undefined
  private _playbackRate: number | undefined
  private _muted: boolean | undefined
  private _labels: Partial<VideoPlayerLabels> | undefined
  private root: HTMLElement | undefined
  private controller: VideoPlayerController | undefined
  private stopI18n: (() => void) | undefined

  get tracks(): readonly VideoCaptionTrack[] {
    if (this._tracks !== undefined) return this._tracks
    const raw = this.getAttribute('tracks')
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch { return [] }
  }
  set tracks(v: readonly VideoCaptionTrack[]) { this._tracks = v; this.controller?.sync() }

  get captionsEnabled(): boolean | undefined { return this._captionsEnabled !== undefined ? this._captionsEnabled : parseBoolAttr(this, 'captions-enabled') }
  set captionsEnabled(v: boolean | undefined) { this._captionsEnabled = v; this.controller?.sync() }

  get activeTrack(): string | undefined { return this._activeTrack !== undefined ? this._activeTrack : (this.getAttribute('active-track') ?? undefined) }
  set activeTrack(v: string | undefined) { this._activeTrack = v; this.controller?.sync() }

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

  get muted(): boolean | undefined { return this._muted !== undefined ? this._muted : parseBoolAttr(this, 'muted') }
  set muted(v: boolean | undefined) { this._muted = v; this.controller?.sync() }

  get labels(): Partial<VideoPlayerLabels> | undefined { return this._labels }
  set labels(v: Partial<VideoPlayerLabels> | undefined) { this._labels = v; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['tracks', 'captionsEnabled', 'activeTrack', 'playbackRates', 'playbackRate', 'muted', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'video-player'
      this.append(this.root)
      this.controller = new VideoPlayerController(this.root, () => this.options())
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
    if (name === 'tracks') this._tracks = undefined
    else if (name === 'captions-enabled') this._captionsEnabled = undefined
    else if (name === 'active-track') this._activeTrack = undefined
    else if (name === 'playback-rates') this._playbackRates = undefined
    else if (name === 'playback-rate') this._playbackRate = undefined
    else if (name === 'muted') this._muted = undefined
    this.controller?.sync()
  }

  private options(): VideoPlayerOptions {
    const preloadAttr = this.getAttribute('preload')
    const preload = preloadAttr === 'none' || preloadAttr === 'metadata' || preloadAttr === 'auto' ? preloadAttr : undefined
    return {
      src: this.getAttribute('src') ?? '',
      poster: this.getAttribute('poster') ?? undefined,
      title: this.getAttribute('title') ?? undefined,
      label: this.getAttribute('label') ?? undefined,
      tracks: this.tracks,
      captionsEnabled: this.captionsEnabled,
      defaultCaptionsEnabled: parseBoolAttr(this, 'default-captions-enabled'),
      activeTrack: this.activeTrack,
      defaultActiveTrack: this.getAttribute('default-active-track') ?? undefined,
      duration: parseNum(this.getAttribute('duration')),
      playbackRate: this.playbackRate,
      defaultPlaybackRate: parseNum(this.getAttribute('default-playback-rate')),
      playbackRates: this.playbackRates,
      preload,
      loop: this.hasAttribute('loop'),
      muted: this.muted,
      defaultMuted: parseBoolAttr(this, 'default-muted'),
      crossOrigin: this.hasAttribute('crossorigin')
        ? this.getAttribute('crossorigin') === 'use-credentials' ? 'use-credentials' : 'anonymous'
        : undefined,
      playsInline: parseBoolAttr(this, 'plays-inline'),
      showTranscript: this.hasAttribute('show-transcript'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onPlayChange: playing => this.emit('um-play-change', { playing }),
      onTimeChange: time => this.emit('um-time-change', { time }),
      onCaptionsChange: (enabled, track) => this.emit('um-captions-change', { enabled, track }),
      onPlaybackRateChange: rate => this.emit('um-playback-rate-change', { rate }),
      onMutedChange: muted => this.emit('um-muted-change', { muted }),
      onFullscreenChange: fullscreen => this.emit('um-fullscreen-change', { fullscreen }),
      onError: message => this.emit('um-error', { message }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }
}
