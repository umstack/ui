import { inlineArrowStep } from './direction.js'
import { activeMarkerIndex, clampMediaTime, formatMediaTime, isSafeMediaUrl, normalizePlaybackRates } from './media-time.js'

export interface AudioMarker {
  /** Timestamp in seconds (>= 0). */
  time: number
  /** Short chapter or bookmark title. */
  label: string
}

export interface AudioPlayerLabels {
  player: string
  play: string
  pause: string
  seek: string
  skipBack: (seconds: number) => string
  skipForward: (seconds: number) => string
  mute: string
  unmute: string
  volume: string
  speed: string
  markers: string
  markerAt: (label: string, time: string) => string
  timeDisplay: (current: string, total: string) => string
  speedChanged: (rate: number) => string
  jumpedToMarker: (label: string, time: string) => string
  loadError: string
}

export interface AudioPlayerOptions {
  src: string
  /** Track title shown in the player header. */
  title?: string
  /** Secondary metadata such as speaker, course, or artist. */
  subtitle?: string
  /** Accessible name of the audio player region. */
  label?: string
  /** Known duration in seconds before media metadata loads. */
  duration?: number
  /** Controlled playback speed multiplier (e.g. 1, 1.5). */
  playbackRate?: number
  /** Initial playback speed when uncontrolled (default 1). */
  defaultPlaybackRate?: number
  /** Available playback speed multipliers. */
  playbackRates?: readonly number[]
  /** Time marks / chapters shown along the timeline and as quick-jump buttons. */
  markers?: readonly AudioMarker[]
  /** Controlled current playback time in seconds. */
  currentTime?: number
  preload?: 'none' | 'metadata' | 'auto'
  loop?: boolean
  /** Controlled muted state. */
  muted?: boolean
  defaultMuted?: boolean
  /** Seconds skipped by the back/forward buttons (default 10). */
  skipSeconds?: number
  onPlayChange?: (playing: boolean) => void
  onTimeChange?: (time: number) => void
  onPlaybackRateChange?: (rate: number) => void
  onMarkerSelect?: (marker: AudioMarker, index: number) => void
  onError?: (message: string) => void
  labels?: Partial<AudioPlayerLabels>
}

const defaultAudioLabels: AudioPlayerLabels = {
  player: 'Audio player',
  play: 'Play',
  pause: 'Pause',
  seek: 'Seek timeline',
  skipBack: seconds => `Skip back ${seconds} seconds`,
  skipForward: seconds => `Skip forward ${seconds} seconds`,
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  speed: 'Playback speed',
  markers: 'Time marks',
  markerAt: (label, time) => `${label} at ${time}`,
  timeDisplay: (current, total) => `${current} of ${total}`,
  speedChanged: rate => `Playback speed ${rate}x`,
  jumpedToMarker: (label, time) => `Jumped to ${label} at ${time}`,
  loadError: 'This audio file could not be played.',
}

export function audioPlayerLabels(labels?: Partial<AudioPlayerLabels>): AudioPlayerLabels {
  return { ...defaultAudioLabels, ...labels }
}

/** Returns markers with valid finite times >= 0 sorted chronologically. */
export function sortAudioMarkers(markers?: readonly AudioMarker[]): AudioMarker[] {
  if (!markers || markers.length === 0) return []
  return markers
    .filter(marker => Number.isFinite(marker.time) && marker.time >= 0 && Boolean(marker.label))
    .map(marker => ({ time: marker.time, label: marker.label }))
    .sort((a, b) => a.time - b.time)
}

const SVG_NS = 'http://www.w3.org/2000/svg'

function svgIcon(pathData: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', pathData)
  svg.append(path)
  return svg
}

const PLAY_ICON = 'M7 5l12 7-12 7V5z'
const PAUSE_ICON = 'M7 5h3v14H7zM14 5h3v14h-3z'
const VOLUME_ICON = 'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13'
const MUTED_ICON = 'M11 5L6 9H3v6h3l5 4V5zM22 9l-6 6M16 9l6 6'
const SKIP_BACK_ICON = 'M11 17l-5-5 5-5M18 17l-5-5 5-5'
const SKIP_FWD_ICON = 'M13 17l5-5-5-5M6 17l5-5-5-5'

/** Manages native HTMLAudioElement playback, speed control, and time-mark chapters across all adapters. */
export class AudioPlayerController {
  private abort: AbortController | undefined
  private playing = false
  private currentTime = 0
  private mediaDuration = 0
  private internalRate = 1
  private internalMuted = false
  private volume = 1
  private hasError = false
  private sortedMarkers: AudioMarker[] = []
  private lastRatesKey = ''
  private lastMarkersKey = ''
  private lastSrc = ''

  private audioEl: HTMLAudioElement | undefined
  private headerEl: HTMLDivElement | undefined
  private titleEl: HTMLParagraphElement | undefined
  private subtitleEl: HTMLParagraphElement | undefined
  private playBtn: HTMLButtonElement | undefined
  private skipBackBtn: HTMLButtonElement | undefined
  private skipForwardBtn: HTMLButtonElement | undefined
  private seekWrap: HTMLDivElement | undefined
  private seekInput: HTMLInputElement | undefined
  private ticksEl: HTMLDivElement | undefined
  private timeEl: HTMLSpanElement | undefined
  private speedSelect: HTMLSelectElement | undefined
  private muteBtn: HTMLButtonElement | undefined
  private volumeInput: HTMLInputElement | undefined
  private markersNav: HTMLElement | undefined
  private markersList: HTMLOListElement | undefined
  private errorEl: HTMLParagraphElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => AudioPlayerOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    const initial = this.readOptions()
    this.internalRate = initial.defaultPlaybackRate && initial.defaultPlaybackRate > 0 ? initial.defaultPlaybackRate : 1
    this.internalMuted = Boolean(initial.defaultMuted)

    const audio = document.createElement('audio')
    audio.className = 'audio-player-media'

    const header = document.createElement('div')
    header.className = 'audio-player-header'
    const title = document.createElement('p')
    title.className = 'audio-player-title'
    const subtitle = document.createElement('p')
    subtitle.className = 'audio-player-subtitle'
    header.append(title, subtitle)

    const controls = document.createElement('div')
    controls.className = 'audio-player-controls'

    const playBtn = document.createElement('button')
    playBtn.type = 'button'
    playBtn.className = 'audio-player-btn audio-player-play'

    const skipBackBtn = document.createElement('button')
    skipBackBtn.type = 'button'
    skipBackBtn.className = 'audio-player-btn audio-player-skip-back'
    skipBackBtn.append(svgIcon(SKIP_BACK_ICON))

    const skipForwardBtn = document.createElement('button')
    skipForwardBtn.type = 'button'
    skipForwardBtn.className = 'audio-player-btn audio-player-skip-forward'
    skipForwardBtn.append(svgIcon(SKIP_FWD_ICON))

    const seekWrap = document.createElement('div')
    seekWrap.className = 'audio-player-seek-wrap'
    const seekInput = document.createElement('input')
    seekInput.type = 'range'
    seekInput.className = 'audio-player-seek'
    seekInput.min = '0'
    seekInput.max = '0'
    seekInput.step = '0.1'
    seekInput.value = '0'
    const ticks = document.createElement('div')
    ticks.className = 'audio-player-ticks'
    ticks.setAttribute('aria-hidden', 'true')
    seekWrap.append(ticks, seekInput)

    const timeEl = document.createElement('span')
    timeEl.className = 'audio-player-time'

    const speedSelect = document.createElement('select')
    speedSelect.className = 'audio-player-speed'

    const volumeWrap = document.createElement('div')
    volumeWrap.className = 'audio-player-volume-wrap'
    const muteBtn = document.createElement('button')
    muteBtn.type = 'button'
    muteBtn.className = 'audio-player-btn audio-player-mute'
    const volumeInput = document.createElement('input')
    volumeInput.type = 'range'
    volumeInput.className = 'audio-player-volume'
    volumeInput.min = '0'
    volumeInput.max = '1'
    volumeInput.step = '0.05'
    volumeInput.value = '1'
    volumeWrap.append(muteBtn, volumeInput)

    controls.append(playBtn, skipBackBtn, skipForwardBtn, seekWrap, timeEl, speedSelect, volumeWrap)

    const markersNav = document.createElement('nav')
    markersNav.className = 'audio-player-markers-nav'
    const markersList = document.createElement('ol')
    markersList.className = 'audio-player-markers'
    markersNav.append(markersList)

    const errorEl = document.createElement('p')
    errorEl.className = 'audio-player-error'
    errorEl.setAttribute('role', 'alert')
    errorEl.hidden = true

    const statusEl = document.createElement('p')
    statusEl.className = 'audio-player-status'
    statusEl.setAttribute('role', 'status')

    this.root.replaceChildren(audio, header, controls, markersNav, errorEl, statusEl)

    this.audioEl = audio
    this.headerEl = header
    this.titleEl = title
    this.subtitleEl = subtitle
    this.playBtn = playBtn
    this.skipBackBtn = skipBackBtn
    this.skipForwardBtn = skipForwardBtn
    this.seekWrap = seekWrap
    this.seekInput = seekInput
    this.ticksEl = ticks
    this.timeEl = timeEl
    this.speedSelect = speedSelect
    this.muteBtn = muteBtn
    this.volumeInput = volumeInput
    this.markersNav = markersNav
    this.markersList = markersList
    this.errorEl = errorEl
    this.statusEl = statusEl

    // Audio element events
    audio.addEventListener('play', () => this.setPlaying(true, true), { signal })
    audio.addEventListener('pause', () => this.setPlaying(false, true), { signal })
    audio.addEventListener('ended', () => this.setPlaying(false, true), { signal })
    audio.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) this.mediaDuration = audio.duration
      this.hasError = false
      this.updatePlaybackUi()
      this.renderTicks()
    }, { signal })
    audio.addEventListener('durationchange', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) this.mediaDuration = audio.duration
      this.updatePlaybackUi()
      this.renderTicks()
    }, { signal })
    audio.addEventListener('timeupdate', () => {
      if (this.readOptions().currentTime === undefined) {
        this.currentTime = audio.currentTime
        this.updatePlaybackUi()
      }
      this.readOptions().onTimeChange?.(audio.currentTime)
    }, { signal })
    audio.addEventListener('error', () => {
      const options = this.readOptions()
      const labels = audioPlayerLabels(options.labels)
      this.hasError = true
      this.setPlaying(false, false)
      this.updateErrorUi(labels.loadError)
      options.onError?.(labels.loadError)
    }, { signal })

    // Control listeners
    playBtn.addEventListener('click', () => this.togglePlay(), { signal })
    skipBackBtn.addEventListener('click', () => {
      const skip = this.readOptions().skipSeconds ?? 10
      this.seekTo(this.effectiveTime() - skip)
    }, { signal })
    skipForwardBtn.addEventListener('click', () => {
      const skip = this.readOptions().skipSeconds ?? 10
      this.seekTo(this.effectiveTime() + skip)
    }, { signal })
    seekInput.addEventListener('input', () => {
      this.seekTo(Number(seekInput.value))
    }, { signal })
    speedSelect.addEventListener('change', () => {
      const nextRate = Number(speedSelect.value)
      if (!Number.isFinite(nextRate) || nextRate <= 0) return
      const options = this.readOptions()
      const labels = audioPlayerLabels(options.labels)
      if (options.playbackRate === undefined) {
        this.internalRate = nextRate
        audio.playbackRate = nextRate
      } else {
        speedSelect.value = String(this.effectiveRate(options))
      }
      if (this.statusEl) this.statusEl.textContent = labels.speedChanged(nextRate)
      options.onPlaybackRateChange?.(nextRate)
    }, { signal })
    muteBtn.addEventListener('click', () => {
      const options = this.readOptions()
      if (options.muted === undefined) {
        this.internalMuted = !this.internalMuted
        audio.muted = this.internalMuted
      }
      this.updateVolumeUi()
    }, { signal })
    volumeInput.addEventListener('input', () => {
      const nextVol = Math.max(0, Math.min(1, Number(volumeInput.value)))
      this.volume = nextVol
      audio.volume = nextVol
      if (nextVol > 0 && this.internalMuted && this.readOptions().muted === undefined) {
        this.internalMuted = false
        audio.muted = false
      }
      this.updateVolumeUi()
    }, { signal })

    markersList.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-marker-index]') : null
      if (!button) return
      const idx = Number(button.dataset.markerIndex)
      const marker = this.sortedMarkers[idx]
      if (!marker) return
      const options = this.readOptions()
      const labels = audioPlayerLabels(options.labels)
      this.seekTo(marker.time)
      if (this.statusEl) this.statusEl.textContent = labels.jumpedToMarker(marker.label, formatMediaTime(marker.time))
      options.onMarkerSelect?.(marker, idx)
    }, { signal })

    this.root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return
      const options = this.readOptions()
      const skip = options.skipSeconds ?? 10
      const step = inlineArrowStep(event.key, this.root)
      if (step !== undefined) {
        event.preventDefault()
        this.seekTo(this.effectiveTime() + step * 5)
      } else if (event.key === 'k' || event.key === 'K' || (event.key === ' ' && target?.tagName !== 'BUTTON')) {
        event.preventDefault()
        this.togglePlay()
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault()
        this.muteBtn?.click()
      } else if (event.key === 'j' || event.key === 'J') {
        event.preventDefault()
        this.seekTo(this.effectiveTime() - skip)
      } else if (event.key === 'l' || event.key === 'L') {
        event.preventDefault()
        this.seekTo(this.effectiveTime() + skip)
      }
    }, { signal })

    this.lastRatesKey = ''
    this.lastMarkersKey = ''
    this.lastSrc = ''
    this.sync()
  }

  disconnect() {
    if (this.playing && this.audioEl && !this.audioEl.paused) {
      try { this.audioEl.pause() } catch { /* jsdom */ }
    }
    this.abort?.abort()
    this.abort = undefined
    this.playing = false
  }

  sync() {
    if (!this.abort || !this.audioEl || !this.headerEl || !this.titleEl || !this.subtitleEl
      || !this.skipBackBtn || !this.skipForwardBtn || !this.speedSelect || !this.markersNav) return
    const options = this.readOptions()
    const labels = audioPlayerLabels(options.labels)
    const regionLabel = options.label ?? options.title ?? labels.player
    this.root.setAttribute('aria-label', regionLabel)

    const safeSrc = isSafeMediaUrl(options.src) ? options.src.trim() : ''
    if (safeSrc !== this.lastSrc) {
      this.lastSrc = safeSrc
      this.hasError = false
      this.mediaDuration = 0
      if (safeSrc) this.audioEl.setAttribute('src', safeSrc)
      else this.audioEl.removeAttribute('src')
    }

    this.audioEl.preload = options.preload ?? 'metadata'
    this.audioEl.loop = Boolean(options.loop)

    const rate = this.effectiveRate(options)
    if (this.audioEl.playbackRate !== rate) this.audioEl.playbackRate = rate

    const muted = this.effectiveMuted(options)
    this.audioEl.muted = muted

    if (options.currentTime !== undefined && Number.isFinite(options.currentTime)) {
      const clamped = clampMediaTime(options.currentTime, this.effectiveDuration(options))
      this.currentTime = clamped
      try {
        if (Math.abs(this.audioEl.currentTime - clamped) > 0.2) this.audioEl.currentTime = clamped
      } catch { /* ignore */ }
    }

    // Header
    const hasHeader = Boolean(options.title || options.subtitle)
    this.headerEl.hidden = !hasHeader
    this.titleEl.textContent = options.title ?? ''
    this.titleEl.hidden = !options.title
    this.subtitleEl.textContent = options.subtitle ?? ''
    this.subtitleEl.hidden = !options.subtitle

    // Skip labels
    const skip = options.skipSeconds ?? 10
    this.skipBackBtn.setAttribute('aria-label', labels.skipBack(skip))
    this.skipBackBtn.title = labels.skipBack(skip)
    this.skipForwardBtn.setAttribute('aria-label', labels.skipForward(skip))
    this.skipForwardBtn.title = labels.skipForward(skip)

    // Speed options
    const rates = normalizePlaybackRates(options.playbackRates)
    if (!rates.includes(rate)) rates.push(rate), rates.sort((a, b) => a - b)
    const ratesKey = rates.join(',')
    if (ratesKey !== this.lastRatesKey) {
      this.lastRatesKey = ratesKey
      this.speedSelect.replaceChildren(...rates.map(r => {
        const opt = document.createElement('option')
        opt.value = String(r)
        opt.textContent = `${r}×`
        return opt
      }))
    }
    this.speedSelect.setAttribute('aria-label', labels.speed)
    this.speedSelect.value = String(rate)

    // Markers
    this.sortedMarkers = sortAudioMarkers(options.markers)
    this.markersNav.setAttribute('aria-label', labels.markers)
    const markersKey = this.sortedMarkers.map(m => `${m.time}:${m.label}`).join('|')
    if (markersKey !== this.lastMarkersKey) {
      this.lastMarkersKey = markersKey
      this.renderMarkers(labels)
      this.renderTicks()
    }

    this.updateErrorUi(this.hasError ? labels.loadError : '')
    this.updateVolumeUi()
    this.updatePlaybackUi()
  }

  private effectiveDuration(options = this.readOptions()): number {
    if (this.mediaDuration > 0) return this.mediaDuration
    if (options.duration && Number.isFinite(options.duration) && options.duration > 0) return options.duration
    const lastMarker = this.sortedMarkers.at(-1)?.time ?? 0
    return lastMarker > 0 ? lastMarker : 0
  }

  private effectiveTime(options = this.readOptions()): number {
    if (options.currentTime !== undefined && Number.isFinite(options.currentTime)) return Math.max(0, options.currentTime)
    return Math.max(0, this.currentTime)
  }

  private effectiveRate(options = this.readOptions()): number {
    if (options.playbackRate !== undefined && Number.isFinite(options.playbackRate) && options.playbackRate > 0) {
      return options.playbackRate
    }
    return this.internalRate
  }

  private effectiveMuted(options = this.readOptions()): boolean {
    return options.muted !== undefined ? options.muted : this.internalMuted
  }

  private togglePlay() {
    if (!this.audioEl) return
    if (this.playing) {
      try { this.audioEl.pause() } catch { /* jsdom */ }
      this.setPlaying(false, true)
    } else {
      let result: Promise<void> | undefined
      try { result = this.audioEl.play() } catch { /* jsdom */ }
      this.setPlaying(true, true)
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          this.setPlaying(false, true)
        })
      }
    }
  }

  private setPlaying(next: boolean, notify: boolean) {
    const changed = this.playing !== next
    this.playing = next
    this.root.dataset.playing = next ? 'true' : 'false'
    this.updatePlaybackUi()
    if (changed && notify) this.readOptions().onPlayChange?.(next)
  }

  private seekTo(targetTime: number) {
    const options = this.readOptions()
    const duration = this.effectiveDuration(options)
    const clamped = clampMediaTime(targetTime, duration)
    if (options.currentTime === undefined) {
      this.currentTime = clamped
      if (this.audioEl) {
        try { this.audioEl.currentTime = clamped } catch { /* ignore */ }
      }
      this.updatePlaybackUi()
    }
    options.onTimeChange?.(clamped)
  }

  private renderMarkers(labels: AudioPlayerLabels) {
    if (!this.markersList || !this.markersNav) return
    this.markersNav.hidden = this.sortedMarkers.length === 0
    const items = this.sortedMarkers.map((marker, index) => {
      const li = document.createElement('li')
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'audio-player-marker'
      btn.dataset.markerIndex = String(index)
      const timeText = formatMediaTime(marker.time)
      btn.setAttribute('aria-label', labels.markerAt(marker.label, timeText))
      const timeSpan = document.createElement('span')
      timeSpan.className = 'audio-player-marker-time'
      timeSpan.textContent = timeText
      const labelSpan = document.createElement('span')
      labelSpan.className = 'audio-player-marker-label'
      labelSpan.textContent = marker.label
      btn.append(timeSpan, labelSpan)
      li.append(btn)
      return li
    })
    this.markersList.replaceChildren(...items)
  }

  private renderTicks() {
    if (!this.ticksEl) return
    const duration = this.effectiveDuration()
    if (duration <= 0 || this.sortedMarkers.length === 0) {
      this.ticksEl.replaceChildren()
      return
    }
    const ticks = this.sortedMarkers.map(marker => {
      const pct = Math.max(0, Math.min(100, (marker.time / duration) * 100))
      const dot = document.createElement('span')
      dot.className = 'audio-player-tick'
      dot.style.setProperty('--audio-marker-pos', `${pct}%`)
      return dot
    })
    this.ticksEl.replaceChildren(...ticks)
  }

  private updateVolumeUi() {
    if (!this.muteBtn || !this.volumeInput) return
    const options = this.readOptions()
    const labels = audioPlayerLabels(options.labels)
    const muted = this.effectiveMuted(options)
    this.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false')
    this.muteBtn.setAttribute('aria-label', muted ? labels.unmute : labels.mute)
    this.muteBtn.title = muted ? labels.unmute : labels.mute
    this.muteBtn.replaceChildren(svgIcon(muted ? MUTED_ICON : VOLUME_ICON))
    this.volumeInput.setAttribute('aria-label', labels.volume)
    this.volumeInput.value = muted ? '0' : String(this.volume)
  }

  private updatePlaybackUi() {
    if (!this.playBtn || !this.seekInput || !this.timeEl || !this.markersList) return
    const options = this.readOptions()
    const labels = audioPlayerLabels(options.labels)
    const duration = this.effectiveDuration(options)
    const time = this.effectiveTime(options)
    const currentFormatted = formatMediaTime(time)
    const totalFormatted = formatMediaTime(duration)

    this.root.dataset.playing = this.playing ? 'true' : 'false'
    this.playBtn.setAttribute('aria-pressed', this.playing ? 'true' : 'false')
    this.playBtn.setAttribute('aria-label', this.playing ? labels.pause : labels.play)
    this.playBtn.title = this.playing ? labels.pause : labels.play
    this.playBtn.replaceChildren(svgIcon(this.playing ? PAUSE_ICON : PLAY_ICON))

    this.seekInput.max = String(duration)
    this.seekInput.value = String(Math.min(time, duration || time))
    this.seekInput.setAttribute('aria-label', labels.seek)
    this.seekInput.setAttribute('aria-valuetext', labels.timeDisplay(currentFormatted, totalFormatted))
    const pct = duration > 0 ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0
    this.seekWrap?.style.setProperty('--audio-progress', `${pct}%`)

    this.timeEl.textContent = `${currentFormatted} / ${totalFormatted}`

    const activeIdx = activeMarkerIndex(this.sortedMarkers, time)
    const buttons = this.markersList.querySelectorAll<HTMLButtonElement>('.audio-player-marker')
    buttons.forEach((btn, idx) => {
      if (idx === activeIdx) btn.setAttribute('aria-current', 'true')
      else btn.removeAttribute('aria-current')
    })
  }

  private updateErrorUi(message: string) {
    if (!this.errorEl) return
    this.errorEl.textContent = message
    this.errorEl.hidden = !message
    if (message) this.root.dataset.status = 'error'
    else delete this.root.dataset.status
  }
}
