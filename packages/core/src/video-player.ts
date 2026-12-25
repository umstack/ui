import { inlineArrowStep } from './direction.js'
import { clampMediaTime, formatMediaTime, isSafeMediaUrl, normalizePlaybackRates, parseVttCues } from './media-time.js'
import type { MediaCaptionCue } from './media-time.js'

export interface VideoCaptionTrack {
  /** WebVTT caption URL or safe data URL. */
  src: string
  /** Human-readable track name, e.g. "English" or "Українська". */
  label: string
  /** BCP-47 language code, e.g. "en" or "uk". */
  srcLang: string
  kind?: 'captions' | 'subtitles' | 'descriptions'
  default?: boolean
  /** Optional inline WebVTT text or pre-parsed cues for offline caption overlay and transcript. */
  vtt?: string
  cues?: readonly MediaCaptionCue[]
}

export interface VideoPlayerLabels {
  player: string
  play: string
  pause: string
  seek: string
  mute: string
  unmute: string
  volume: string
  speed: string
  captions: string
  captionsOn: string
  captionsOff: string
  captionTrack: string
  fullscreen: string
  exitFullscreen: string
  transcript: string
  timeDisplay: (current: string, total: string) => string
  trackSelected: (label: string) => string
  loadError: string
}

export interface VideoPlayerOptions {
  src: string
  /** Poster image shown before playback starts. */
  poster?: string
  title?: string
  /** Accessible name of the video player region. */
  label?: string
  /** Caption and subtitle tracks. */
  tracks?: readonly VideoCaptionTrack[]
  /** Controlled captions enabled state. */
  captionsEnabled?: boolean
  /** Initial captions state when tracks are provided (default true). */
  defaultCaptionsEnabled?: boolean
  /** Controlled active caption track `srcLang`. */
  activeTrack?: string
  /** Initial active caption track `srcLang`. */
  defaultActiveTrack?: string
  /** Known duration in seconds before metadata loads. */
  duration?: number
  playbackRate?: number
  defaultPlaybackRate?: number
  playbackRates?: readonly number[]
  preload?: 'none' | 'metadata' | 'auto'
  loop?: boolean
  muted?: boolean
  defaultMuted?: boolean
  playsInline?: boolean
  /** Show an expandable transcript disclosure when inline cues are available. */
  showTranscript?: boolean
  onPlayChange?: (playing: boolean) => void
  onTimeChange?: (time: number) => void
  onCaptionsChange?: (enabled: boolean, track: VideoCaptionTrack | null) => void
  onPlaybackRateChange?: (rate: number) => void
  onFullscreenChange?: (fullscreen: boolean) => void
  onError?: (message: string) => void
  labels?: Partial<VideoPlayerLabels>
}

const defaultVideoLabels: VideoPlayerLabels = {
  player: 'Video player',
  play: 'Play',
  pause: 'Pause',
  seek: 'Seek video',
  mute: 'Mute',
  unmute: 'Unmute',
  volume: 'Volume',
  speed: 'Playback speed',
  captions: 'Captions',
  captionsOn: 'Captions on',
  captionsOff: 'Captions off',
  captionTrack: 'Caption language',
  fullscreen: 'Enter full screen',
  exitFullscreen: 'Exit full screen',
  transcript: 'Transcript',
  timeDisplay: (current, total) => `${current} of ${total}`,
  trackSelected: label => `Captions: ${label}`,
  loadError: 'This video could not be played.',
}

export function videoPlayerLabels(labels?: Partial<VideoPlayerLabels>): VideoPlayerLabels {
  return { ...defaultVideoLabels, ...labels }
}

/** Finds the active caption cue text at `time`, or empty string if none matches. */
export function activeCaptionText(cues: readonly MediaCaptionCue[], time: number): string {
  if (!Number.isFinite(time) || cues.length === 0) return ''
  const matched: string[] = []
  for (const cue of cues) {
    if (time >= cue.start && time <= cue.end) matched.push(cue.text)
  }
  return matched.join('\n')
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
const VOLUME_ICON = 'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7'
const MUTED_ICON = 'M11 5L6 9H3v6h3l5 4V5zM22 9l-6 6M16 9l6 6'
const CAPTIONS_ICON = 'M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM9.5 10.5a2 2 0 100 3M15.5 10.5a2 2 0 100 3'
const FULLSCREEN_ICON = 'M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3'
const EXIT_FS_ICON = 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'

/** Manages native HTMLVideoElement, WebVTT caption tracks, custom controls, and fullscreen across all adapters. */
export class VideoPlayerController {
  private abort: AbortController | undefined
  private playing = false
  private currentTime = 0
  private mediaDuration = 0
  private internalRate = 1
  private internalMuted = false
  private volume = 1
  private internalCaptionsEnabled = true
  private internalActiveTrack = ''
  private fullscreen = false
  private hasError = false
  private parsedCues = new Map<string, MediaCaptionCue[]>()
  private validTracks: VideoCaptionTrack[] = []
  private lastTracksKey = ''
  private lastRatesKey = ''
  private lastSrc = ''

  private stageEl: HTMLDivElement | undefined
  private videoEl: HTMLVideoElement | undefined
  private captionBox: HTMLDivElement | undefined
  private playBtn: HTMLButtonElement | undefined
  private seekWrap: HTMLDivElement | undefined
  private seekInput: HTMLInputElement | undefined
  private timeEl: HTMLSpanElement | undefined
  private muteBtn: HTMLButtonElement | undefined
  private volumeInput: HTMLInputElement | undefined
  private captionsBtn: HTMLButtonElement | undefined
  private trackSelect: HTMLSelectElement | undefined
  private speedSelect: HTMLSelectElement | undefined
  private fullscreenBtn: HTMLButtonElement | undefined
  private transcriptDetails: HTMLDetailsElement | undefined
  private transcriptSummary: HTMLElement | undefined
  private transcriptList: HTMLOListElement | undefined
  private errorEl: HTMLParagraphElement | undefined
  private statusEl: HTMLParagraphElement | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly readOptions: () => VideoPlayerOptions,
  ) {}

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    const initial = this.readOptions()
    this.internalRate = initial.defaultPlaybackRate && initial.defaultPlaybackRate > 0 ? initial.defaultPlaybackRate : 1
    this.internalMuted = Boolean(initial.defaultMuted)
    const initialTracks = this.sanitizeTracks(initial.tracks)
    this.internalCaptionsEnabled = initial.defaultCaptionsEnabled ?? initialTracks.length > 0
    this.internalActiveTrack = initial.defaultActiveTrack
      ?? initialTracks.find(t => t.default)?.srcLang
      ?? initialTracks[0]?.srcLang
      ?? ''

    const stage = document.createElement('div')
    stage.className = 'video-player-stage'

    const video = document.createElement('video')
    video.className = 'video-player-media'
    video.playsInline = initial.playsInline ?? true

    const captionBox = document.createElement('div')
    captionBox.className = 'video-player-caption-box'
    captionBox.setAttribute('aria-live', 'off')
    captionBox.hidden = true

    stage.append(video, captionBox)

    const controls = document.createElement('div')
    controls.className = 'video-player-controls'

    const playBtn = document.createElement('button')
    playBtn.type = 'button'
    playBtn.className = 'video-player-btn video-player-play'

    const seekWrap = document.createElement('div')
    seekWrap.className = 'video-player-seek-wrap'
    const seekInput = document.createElement('input')
    seekInput.type = 'range'
    seekInput.className = 'video-player-seek'
    seekInput.min = '0'
    seekInput.max = '0'
    seekInput.step = '0.1'
    seekInput.value = '0'
    seekWrap.append(seekInput)

    const timeEl = document.createElement('span')
    timeEl.className = 'video-player-time'

    const volumeWrap = document.createElement('div')
    volumeWrap.className = 'video-player-volume-wrap'
    const muteBtn = document.createElement('button')
    muteBtn.type = 'button'
    muteBtn.className = 'video-player-btn video-player-mute'
    const volumeInput = document.createElement('input')
    volumeInput.type = 'range'
    volumeInput.className = 'video-player-volume'
    volumeInput.min = '0'
    volumeInput.max = '1'
    volumeInput.step = '0.05'
    volumeInput.value = '1'
    volumeWrap.append(muteBtn, volumeInput)

    const captionsBtn = document.createElement('button')
    captionsBtn.type = 'button'
    captionsBtn.className = 'video-player-btn video-player-captions'
    captionsBtn.append(svgIcon(CAPTIONS_ICON))

    const trackSelect = document.createElement('select')
    trackSelect.className = 'video-player-track-select'

    const speedSelect = document.createElement('select')
    speedSelect.className = 'video-player-speed'

    const fullscreenBtn = document.createElement('button')
    fullscreenBtn.type = 'button'
    fullscreenBtn.className = 'video-player-btn video-player-fullscreen'

    controls.append(playBtn, seekWrap, timeEl, volumeWrap, captionsBtn, trackSelect, speedSelect, fullscreenBtn)

    const transcriptDetails = document.createElement('details')
    transcriptDetails.className = 'video-player-transcript'
    transcriptDetails.hidden = true
    const transcriptSummary = document.createElement('summary')
    transcriptSummary.className = 'video-player-transcript-summary'
    const transcriptList = document.createElement('ol')
    transcriptList.className = 'video-player-transcript-list'
    transcriptDetails.append(transcriptSummary, transcriptList)

    const errorEl = document.createElement('p')
    errorEl.className = 'video-player-error'
    errorEl.setAttribute('role', 'alert')
    errorEl.hidden = true

    const statusEl = document.createElement('p')
    statusEl.className = 'video-player-status'
    statusEl.setAttribute('role', 'status')

    this.root.replaceChildren(stage, controls, transcriptDetails, errorEl, statusEl)

    this.stageEl = stage
    this.videoEl = video
    this.captionBox = captionBox
    this.playBtn = playBtn
    this.seekWrap = seekWrap
    this.seekInput = seekInput
    this.timeEl = timeEl
    this.muteBtn = muteBtn
    this.volumeInput = volumeInput
    this.captionsBtn = captionsBtn
    this.trackSelect = trackSelect
    this.speedSelect = speedSelect
    this.fullscreenBtn = fullscreenBtn
    this.transcriptDetails = transcriptDetails
    this.transcriptSummary = transcriptSummary
    this.transcriptList = transcriptList
    this.errorEl = errorEl
    this.statusEl = statusEl

    // Media events
    video.addEventListener('click', () => this.togglePlay(), { signal })
    video.addEventListener('play', () => this.setPlaying(true, true), { signal })
    video.addEventListener('pause', () => this.setPlaying(false, true), { signal })
    video.addEventListener('ended', () => this.setPlaying(false, true), { signal })
    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) this.mediaDuration = video.duration
      this.hasError = false
      this.syncTextTrackModes()
      this.updatePlaybackUi()
    }, { signal })
    video.addEventListener('durationchange', () => {
      if (Number.isFinite(video.duration) && video.duration > 0) this.mediaDuration = video.duration
      this.updatePlaybackUi()
    }, { signal })
    video.addEventListener('timeupdate', () => {
      this.currentTime = video.currentTime
      this.updatePlaybackUi()
      this.readOptions().onTimeChange?.(video.currentTime)
    }, { signal })
    video.addEventListener('error', () => {
      const options = this.readOptions()
      const labels = videoPlayerLabels(options.labels)
      this.hasError = true
      this.setPlaying(false, false)
      this.updateErrorUi(labels.loadError)
      options.onError?.(labels.loadError)
    }, { signal })

    // Controls
    playBtn.addEventListener('click', () => this.togglePlay(), { signal })
    seekInput.addEventListener('input', () => this.seekTo(Number(seekInput.value)), { signal })
    muteBtn.addEventListener('click', () => {
      const options = this.readOptions()
      if (options.muted === undefined) {
        this.internalMuted = !this.internalMuted
        video.muted = this.internalMuted
      }
      this.updateVolumeUi()
    }, { signal })
    volumeInput.addEventListener('input', () => {
      const next = Math.max(0, Math.min(1, Number(volumeInput.value)))
      this.volume = next
      video.volume = next
      if (next > 0 && this.internalMuted && this.readOptions().muted === undefined) {
        this.internalMuted = false
        video.muted = false
      }
      this.updateVolumeUi()
    }, { signal })

    captionsBtn.addEventListener('click', () => this.toggleCaptions(), { signal })
    trackSelect.addEventListener('change', () => {
      const selected = trackSelect.value
      if (selected === '') {
        this.requestCaptions(false, null)
      } else {
        const track = this.validTracks.find(t => t.srcLang === selected) ?? null
        this.requestCaptions(Boolean(track), track)
      }
    }, { signal })

    speedSelect.addEventListener('change', () => {
      const nextRate = Number(speedSelect.value)
      if (!Number.isFinite(nextRate) || nextRate <= 0) return
      const options = this.readOptions()
      if (options.playbackRate === undefined) {
        this.internalRate = nextRate
        video.playbackRate = nextRate
      } else {
        speedSelect.value = String(this.effectiveRate(options))
      }
      options.onPlaybackRateChange?.(nextRate)
    }, { signal })

    fullscreenBtn.addEventListener('click', () => this.toggleFullscreen(), { signal })
    document.addEventListener('fullscreenchange', () => {
      const isFs = document.fullscreenElement === this.root || document.fullscreenElement === this.stageEl
      if (this.fullscreen !== isFs) {
        this.fullscreen = isFs
        this.updateFullscreenUi()
        this.readOptions().onFullscreenChange?.(isFs)
      }
    }, { signal })

    transcriptList.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-cue-time]') : null
      if (!btn) return
      const time = Number(btn.dataset.cueTime)
      if (Number.isFinite(time)) this.seekTo(time)
    }, { signal })

    this.root.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) return
      const step = inlineArrowStep(event.key, this.root)
      if (step !== undefined) {
        event.preventDefault()
        this.seekTo(this.currentTime + step * 5)
      } else if (event.key === 'k' || event.key === 'K' || (event.key === ' ' && target?.tagName !== 'BUTTON' && target?.tagName !== 'SUMMARY')) {
        event.preventDefault()
        this.togglePlay()
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault()
        this.muteBtn?.click()
      } else if (event.key === 'c' || event.key === 'C') {
        if (this.validTracks.length > 0) {
          event.preventDefault()
          this.toggleCaptions()
        }
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault()
        this.toggleFullscreen()
      }
    }, { signal })

    this.lastTracksKey = ''
    this.lastRatesKey = ''
    this.lastSrc = ''
    this.sync()
  }

  disconnect() {
    if (this.playing && this.videoEl && !this.videoEl.paused) {
      try { this.videoEl.pause() } catch { /* jsdom */ }
    }
    this.abort?.abort()
    this.abort = undefined
    this.playing = false
  }

  sync() {
    if (!this.abort || !this.videoEl || !this.speedSelect || !this.captionsBtn || !this.trackSelect) return
    const options = this.readOptions()
    const labels = videoPlayerLabels(options.labels)
    this.root.setAttribute('aria-label', options.label ?? options.title ?? labels.player)

    const safeSrc = isSafeMediaUrl(options.src) ? options.src.trim() : ''
    if (safeSrc !== this.lastSrc) {
      this.lastSrc = safeSrc
      this.hasError = false
      this.mediaDuration = 0
      if (safeSrc) this.videoEl.setAttribute('src', safeSrc)
      else this.videoEl.removeAttribute('src')
    }

    const safePoster = isSafeMediaUrl(options.poster) ? options.poster!.trim() : ''
    if (safePoster) this.videoEl.setAttribute('poster', safePoster)
    else this.videoEl.removeAttribute('poster')

    this.videoEl.preload = options.preload ?? 'metadata'
    this.videoEl.loop = Boolean(options.loop)
    this.videoEl.playsInline = options.playsInline ?? true

    const rate = this.effectiveRate(options)
    if (this.videoEl.playbackRate !== rate) this.videoEl.playbackRate = rate
    this.videoEl.muted = this.effectiveMuted(options)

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

    // Tracks
    this.validTracks = this.sanitizeTracks(options.tracks)
    const tracksKey = this.validTracks.map(t => `${t.srcLang}:${t.label}:${t.src}:${t.kind ?? 'captions'}:${t.vtt ?? ''}:${t.cues?.length ?? 0}`).join('|')
    if (tracksKey !== this.lastTracksKey) {
      this.lastTracksKey = tracksKey
      this.rebuildTracks(labels)
    }

    this.syncCaptionControls(labels)
    this.syncTextTrackModes()
    this.updateErrorUi(this.hasError ? labels.loadError : '')
    this.updateVolumeUi()
    this.updateFullscreenUi()
    this.updatePlaybackUi()
  }

  private sanitizeTracks(tracks?: readonly VideoCaptionTrack[]): VideoCaptionTrack[] {
    if (!tracks || tracks.length === 0) return []
    return tracks.filter(t => Boolean(t.srcLang && t.label && (isSafeMediaUrl(t.src) || t.vtt || (t.cues && t.cues.length > 0))))
  }

  private rebuildTracks(labels: VideoPlayerLabels) {
    if (!this.videoEl || !this.trackSelect) return
    this.parsedCues.clear()
    const trackEls: HTMLTrackElement[] = []
    for (const track of this.validTracks) {
      const cues = track.cues ? [...track.cues] : track.vtt ? parseVttCues(track.vtt) : []
      if (cues.length > 0) this.parsedCues.set(track.srcLang, cues)
      if (isSafeMediaUrl(track.src)) {
        const el = document.createElement('track')
        el.kind = track.kind ?? 'captions'
        el.src = track.src.trim()
        el.srclang = track.srcLang
        el.label = track.label
        if (track.default) el.default = true
        trackEls.push(el)
      }
    }
    this.videoEl.replaceChildren(...trackEls)

    if (!this.internalActiveTrack || !this.validTracks.some(t => t.srcLang === this.internalActiveTrack)) {
      this.internalActiveTrack = this.validTracks.find(t => t.default)?.srcLang ?? this.validTracks[0]?.srcLang ?? ''
    }

    const selectOpts: HTMLOptionElement[] = []
    const offOpt = document.createElement('option')
    offOpt.value = ''
    offOpt.textContent = labels.captionsOff
    selectOpts.push(offOpt)
    for (const track of this.validTracks) {
      const opt = document.createElement('option')
      opt.value = track.srcLang
      opt.textContent = track.label
      selectOpts.push(opt)
    }
    this.trackSelect.replaceChildren(...selectOpts)
    this.trackSelect.setAttribute('aria-label', labels.captionTrack)
  }

  private effectiveCaptionsEnabled(options = this.readOptions()): boolean {
    if (this.validTracks.length === 0) return false
    return options.captionsEnabled !== undefined ? options.captionsEnabled : this.internalCaptionsEnabled
  }

  private effectiveActiveTrack(options = this.readOptions()): VideoCaptionTrack | null {
    if (this.validTracks.length === 0) return null
    const lang = options.activeTrack ?? this.internalActiveTrack
    return this.validTracks.find(t => t.srcLang === lang) ?? this.validTracks[0] ?? null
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

  private effectiveDuration(options = this.readOptions()): number {
    if (this.mediaDuration > 0) return this.mediaDuration
    if (options.duration && Number.isFinite(options.duration) && options.duration > 0) return options.duration
    return 0
  }

  private toggleCaptions() {
    if (this.validTracks.length === 0) return
    const enabled = this.effectiveCaptionsEnabled()
    const track = this.effectiveActiveTrack()
    this.requestCaptions(!enabled, !enabled ? track : null)
  }

  private requestCaptions(enabled: boolean, track: VideoCaptionTrack | null) {
    const options = this.readOptions()
    const labels = videoPlayerLabels(options.labels)
    if (options.captionsEnabled === undefined) this.internalCaptionsEnabled = enabled
    if (options.activeTrack === undefined && track) this.internalActiveTrack = track.srcLang
    this.syncCaptionControls(labels)
    this.syncTextTrackModes()
    this.updateCaptionOverlay()
    if (this.statusEl) {
      this.statusEl.textContent = enabled && track ? labels.trackSelected(track.label) : labels.captionsOff
    }
    options.onCaptionsChange?.(enabled, enabled ? track : null)
  }

  private syncCaptionControls(labels: VideoPlayerLabels) {
    if (!this.captionsBtn || !this.trackSelect || !this.transcriptDetails || !this.transcriptSummary || !this.transcriptList) return
    const hasTracks = this.validTracks.length > 0
    const enabled = this.effectiveCaptionsEnabled()
    const active = enabled ? this.effectiveActiveTrack() : null

    this.captionsBtn.hidden = !hasTracks
    this.captionsBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false')
    this.captionsBtn.setAttribute('aria-label', enabled ? labels.captionsOn : labels.captionsOff)
    this.captionsBtn.title = enabled ? labels.captionsOn : labels.captionsOff

    this.trackSelect.hidden = this.validTracks.length < 2
    this.trackSelect.value = enabled && active ? active.srcLang : ''

    this.root.dataset.captions = enabled ? 'on' : 'off'
    if (enabled && active) this.root.dataset.activeTrack = active.srcLang
    else delete this.root.dataset.activeTrack

    // Transcript disclosure when showTranscript is true and cues exist for the active/first track.
    const options = this.readOptions()
    const transcriptTrack = active ?? this.effectiveActiveTrack(options)
    const cues = transcriptTrack ? this.parsedCues.get(transcriptTrack.srcLang) ?? [] : []
    const showTranscript = Boolean(options.showTranscript && cues.length > 0)
    this.transcriptDetails.hidden = !showTranscript
    this.transcriptSummary.textContent = labels.transcript
    if (showTranscript) {
      this.transcriptList.replaceChildren(...cues.map(cue => {
        const li = document.createElement('li')
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'video-player-cue-btn'
        btn.dataset.cueTime = String(cue.start)
        const timeSpan = document.createElement('span')
        timeSpan.className = 'video-player-cue-time'
        timeSpan.textContent = formatMediaTime(cue.start)
        const textSpan = document.createElement('span')
        textSpan.className = 'video-player-cue-text'
        textSpan.textContent = cue.text
        btn.append(timeSpan, textSpan)
        li.append(btn)
        return li
      }))
    }
  }

  private syncTextTrackModes() {
    const textTracks = this.videoEl?.textTracks
    if (!textTracks || textTracks.length === 0) return
    const enabled = this.effectiveCaptionsEnabled()
    const active = this.effectiveActiveTrack()
    for (let i = 0; i < textTracks.length; i++) {
      const tt = textTracks[i]!
      const match = enabled && active && tt.language === active.srcLang
      tt.mode = match ? 'showing' : 'disabled'
    }
  }

  private updateCaptionOverlay() {
    if (!this.captionBox) return
    const enabled = this.effectiveCaptionsEnabled()
    const active = this.effectiveActiveTrack()
    if (!enabled || !active) {
      this.captionBox.textContent = ''
      this.captionBox.hidden = true
      return
    }
    const cues = this.parsedCues.get(active.srcLang)
    if (!cues || cues.length === 0) {
      this.captionBox.textContent = ''
      this.captionBox.hidden = true
      return
    }
    const text = activeCaptionText(cues, this.currentTime)
    this.captionBox.textContent = text
    this.captionBox.hidden = !text
  }

  private togglePlay() {
    if (!this.videoEl) return
    if (this.playing) {
      try { this.videoEl.pause() } catch { /* jsdom */ }
      this.setPlaying(false, true)
    } else {
      let result: Promise<void> | undefined
      try { result = this.videoEl.play() } catch { /* jsdom */ }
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
    const duration = this.effectiveDuration()
    const clamped = clampMediaTime(targetTime, duration)
    this.currentTime = clamped
    if (this.videoEl) {
      try { this.videoEl.currentTime = clamped } catch { /* ignore */ }
    }
    this.updatePlaybackUi()
    this.readOptions().onTimeChange?.(clamped)
  }

  private toggleFullscreen() {
    const canFs = typeof this.root.requestFullscreen === 'function'
    if (!canFs) return
    if (document.fullscreenElement === this.root) {
      void document.exitFullscreen?.().catch(() => {})
    } else {
      void this.root.requestFullscreen().catch(() => {})
    }
  }

  private updateVolumeUi() {
    if (!this.muteBtn || !this.volumeInput) return
    const options = this.readOptions()
    const labels = videoPlayerLabels(options.labels)
    const muted = this.effectiveMuted(options)
    this.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false')
    this.muteBtn.setAttribute('aria-label', muted ? labels.unmute : labels.mute)
    this.muteBtn.title = muted ? labels.unmute : labels.mute
    this.muteBtn.replaceChildren(svgIcon(muted ? MUTED_ICON : VOLUME_ICON))
    this.volumeInput.setAttribute('aria-label', labels.volume)
    this.volumeInput.value = muted ? '0' : String(this.volume)
  }

  private updateFullscreenUi() {
    if (!this.fullscreenBtn) return
    const labels = videoPlayerLabels(this.readOptions().labels)
    const supported = typeof this.root.requestFullscreen === 'function'
    this.fullscreenBtn.disabled = !supported
    this.fullscreenBtn.setAttribute('aria-pressed', this.fullscreen ? 'true' : 'false')
    this.fullscreenBtn.setAttribute('aria-label', this.fullscreen ? labels.exitFullscreen : labels.fullscreen)
    this.fullscreenBtn.title = this.fullscreen ? labels.exitFullscreen : labels.fullscreen
    this.fullscreenBtn.replaceChildren(svgIcon(this.fullscreen ? EXIT_FS_ICON : FULLSCREEN_ICON))
  }

  private updatePlaybackUi() {
    if (!this.playBtn || !this.seekInput || !this.timeEl) return
    const options = this.readOptions()
    const labels = videoPlayerLabels(options.labels)
    const duration = this.effectiveDuration(options)
    const currentFormatted = formatMediaTime(this.currentTime)
    const totalFormatted = formatMediaTime(duration)

    this.root.dataset.playing = this.playing ? 'true' : 'false'
    this.playBtn.setAttribute('aria-pressed', this.playing ? 'true' : 'false')
    this.playBtn.setAttribute('aria-label', this.playing ? labels.pause : labels.play)
    this.playBtn.title = this.playing ? labels.pause : labels.play
    this.playBtn.replaceChildren(svgIcon(this.playing ? PAUSE_ICON : PLAY_ICON))

    this.seekInput.max = String(duration)
    this.seekInput.value = String(Math.min(this.currentTime, duration || this.currentTime))
    this.seekInput.setAttribute('aria-label', labels.seek)
    this.seekInput.setAttribute('aria-valuetext', labels.timeDisplay(currentFormatted, totalFormatted))
    const pct = duration > 0 ? Math.max(0, Math.min(100, (this.currentTime / duration) * 100)) : 0
    this.seekWrap?.style.setProperty('--video-progress', `${pct}%`)

    this.timeEl.textContent = `${currentFormatted} / ${totalFormatted}`
    this.updateCaptionOverlay()
  }

  private updateErrorUi(message: string) {
    if (!this.errorEl) return
    this.errorEl.textContent = message
    this.errorEl.hidden = !message
    if (message) this.root.dataset.status = 'error'
    else delete this.root.dataset.status
  }
}
