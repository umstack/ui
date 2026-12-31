import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { adopt, create, createButton, setAttribute, setIcon, setName, setText, syncChildren } from './media-dom.js'
import { MediaPlayerController } from './media-player.js'
import type { MediaPlayerLabels, MediaPlayerOptions } from './media-player.js'
import { formatMediaTime, parseVttCues, safeMediaUrl } from './media-time.js'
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

export interface VideoPlayerLabels extends MediaPlayerLabels {
  /** Name of the captions button, which says itself whether it is pressed. */
  captions: string
  /** Announced, and shown in the language list, when captions are off. */
  captionsOff: string
  captionTrack: string
  fullscreen: string
  exitFullscreen: string
  pictureInPicture: string
  exitPictureInPicture: string
  transcript: string
  trackSelected: (label: string) => string
}

export interface VideoPlayerOptions extends MediaPlayerOptions {
  /** Poster image shown before playback starts. */
  poster?: string
  /** Caption and subtitle tracks. */
  tracks?: readonly VideoCaptionTrack[]
  /** Controlled captions enabled state. */
  captionsEnabled?: boolean
  /** Initial captions state when tracks are provided (default true). */
  defaultCaptionsEnabled?: boolean
  /** Controlled active caption track `srcLang`. */
  activeTrack?: string
  /** Initial active caption track `srcLang`. Without it: the default track, the page language, the first track. */
  defaultActiveTrack?: string
  /** Needed to load caption files from another origin, which must allow it. */
  crossOrigin?: 'anonymous' | 'use-credentials'
  playsInline?: boolean
  /** Show an expandable transcript disclosure when inline cues are available. */
  showTranscript?: boolean
  onCaptionsChange?: (enabled: boolean, track: VideoCaptionTrack | null) => void
  onFullscreenChange?: (fullscreen: boolean) => void
  labels?: Partial<VideoPlayerLabels>
}

export function videoPlayerLabels(labels?: Partial<VideoPlayerLabels>, i18n: I18nContextValue = defaultI18nContext()): VideoPlayerLabels {
  const { t } = i18n
  return {
    player: t('videoPlayer.player', 'Video player'),
    play: t('mediaPlayer.play', 'Play'),
    pause: t('mediaPlayer.pause', 'Pause'),
    seek: t('videoPlayer.seek', 'Seek video'),
    mute: t('mediaPlayer.mute', 'Mute'),
    unmute: t('mediaPlayer.unmute', 'Unmute'),
    volume: t('mediaPlayer.volume', 'Volume'),
    speed: t('mediaPlayer.speed', 'Playback speed'),
    captions: t('videoPlayer.captions', 'Captions'),
    captionsOff: t('videoPlayer.captionsOff', 'Captions off'),
    captionTrack: t('videoPlayer.captionTrack', 'Caption language'),
    trackSelected: label => t('videoPlayer.trackSelected', 'Captions: {label}', { label }),
    fullscreen: t('videoPlayer.fullscreen', 'Enter full screen'),
    exitFullscreen: t('videoPlayer.exitFullscreen', 'Exit full screen'),
    pictureInPicture: t('videoPlayer.pictureInPicture', 'Enter picture in picture'),
    exitPictureInPicture: t('videoPlayer.exitPictureInPicture', 'Exit picture in picture'),
    transcript: t('videoPlayer.transcript', 'Transcript'),
    timeDisplay: (current, total) => t('mediaPlayer.timeDisplay', '{current} of {total}', { current, total }),
    loading: t('mediaPlayer.loading', 'Loading…'),
    playBlocked: t('mediaPlayer.playBlocked', 'The browser did not start playback. Press Play again.'),
    loadError: t('videoPlayer.loadError', 'This video could not be played. Check your connection and press Play again.'),
    ...labels,
  }
}

/** Finds the active caption cue text at `time`, or empty string if none matches. */
export function activeCaptionText(cues: readonly MediaCaptionCue[], time: number): string {
  if (!Number.isFinite(time) || cues.length === 0) return ''
  const matched: string[] = []
  for (const cue of cues) {
    if (time >= cue.start && time < cue.end) matched.push(cue.text)
  }
  return matched.join('\n')
}

export interface VideoPlayerView {
  label: string
  src: string | undefined
  poster: string | undefined
  preload: 'none' | 'metadata' | 'auto'
  tracks: { src: string; srcLang: string; label: string; kind: 'captions' | 'subtitles' | 'descriptions'; default: boolean }[]
}

/** The video element and its caption files, without a DOM, so that adapters can render them on the server. */
export function videoPlayerView(options: VideoPlayerOptions): VideoPlayerView {
  return {
    label: options.label ?? options.title ?? videoPlayerLabels(options.labels, options.i18n).player,
    src: safeMediaUrl(options.src),
    poster: safeMediaUrl(options.poster),
    preload: options.preload ?? 'metadata',
    tracks: usableTracks(options.tracks).flatMap(track => {
      const src = safeMediaUrl(track.src)
      return src ? [{ src, srcLang: track.srcLang, label: track.label, kind: track.kind ?? 'captions', default: Boolean(track.default) }] : []
    }),
  }
}

function usableTracks(tracks: readonly VideoCaptionTrack[] | undefined): VideoCaptionTrack[] {
  return (tracks ?? []).filter(track => track.srcLang && track.label && (safeMediaUrl(track.src) || track.vtt || track.cues?.length))
}

const CAPTIONS_ICON = 'M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM9.5 10.5a2 2 0 100 3M15.5 10.5a2 2 0 100 3'
const FULLSCREEN_ICON = 'M8 3H5a2 2 0 00-2 2v3M21 8V5a2 2 0 00-2-2h-3M3 16v3a2 2 0 002 2h3M16 21h3a2 2 0 002-2v-3'
const EXIT_FULLSCREEN_ICON = 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7'
const PICTURE_IN_PICTURE_ICON = 'M20 11V6a1 1 0 00-1-1H4a1 1 0 00-1 1v11a1 1 0 001 1h6M14 14h7v5h-7z'

/** iPhone: only the video itself can fill the screen, with native controls. */
interface WebKitVideo extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void
}

/** Native `<video>` playback with captions, a transcript, full screen, and picture in picture. */
export class VideoPlayerController extends MediaPlayerController<VideoPlayerOptions, VideoPlayerLabels> {
  private tracks: VideoCaptionTrack[] = []
  private tracksKey = ''
  private cues = new Map<string, readonly MediaCaptionCue[]>()
  private transcriptCues: readonly MediaCaptionCue[] | undefined
  private captionsEnabled = true
  private activeLang: string | undefined
  /** Language on the screen, '' for off, undefined before the first render. */
  private shownLang: string | undefined
  private fullscreen = false
  /** The browser draws the picture outside the player, where our caption box is not visible. */
  private nativeSurface = false

  private video!: WebKitVideo
  private captionBox!: HTMLDivElement
  private captionsButton!: HTMLButtonElement
  private trackSelect!: HTMLSelectElement
  private pictureInPictureButton!: HTMLButtonElement
  private fullscreenButton!: HTMLButtonElement
  private transcript!: HTMLDetailsElement
  private transcriptSummary!: HTMLElement
  private transcriptList!: HTMLOListElement

  constructor(root: HTMLElement, readOptions: () => VideoPlayerOptions) {
    super(root, readOptions, 'video-player')
  }

  override disconnect() {
    // The small window outlives the page element.
    if (this.video && document.pictureInPictureElement === this.video) void document.exitPictureInPicture().catch(() => {})
    super.disconnect()
  }

  protected labels(options: VideoPlayerOptions) { return videoPlayerLabels(options.labels, options.i18n) }

  protected buildMedia() {
    const stage = adopt(this.root, 'div', 'video-player-stage')
    this.video = adopt(stage, 'video', 'video-player-media')
    this.captionBox = adopt(stage, 'div', 'video-player-caption-box')
    this.captionBox.hidden = true
    return this.video
  }

  protected buildExtras(options: VideoPlayerOptions) {
    this.captionsEnabled = options.defaultCaptionsEnabled ?? true
    this.activeLang = options.defaultActiveTrack
    this.captionsButton = createButton('video-player-btn video-player-captions', CAPTIONS_ICON)
    this.trackSelect = create('select', 'video-player-track-select')
    this.pictureInPictureButton = createButton('video-player-btn video-player-pip', PICTURE_IN_PICTURE_ICON, 'um-mirror-rtl')
    this.fullscreenButton = createButton('video-player-btn video-player-fullscreen', FULLSCREEN_ICON)
    this.speedSelect.before(this.captionsButton, this.trackSelect)
    this.controls.append(this.pictureInPictureButton, this.fullscreenButton)

    this.transcript = create('details', 'video-player-transcript')
    this.transcriptSummary = create('summary', 'video-player-transcript-summary')
    this.transcriptList = create('ol', 'video-player-transcript-list')
    this.transcriptList.setAttribute('role', 'list')
    this.transcript.append(this.transcriptSummary, this.transcriptList)
    this.root.append(this.transcript)
  }

  protected listenExtras(signal: AbortSignal) {
    const { video } = this
    video.addEventListener('click', () => this.togglePlay(), { signal })
    this.captionsButton.addEventListener('click', () => this.toggleCaptions(), { signal })
    this.trackSelect.addEventListener('change', () => {
      const track = this.tracks.find(({ srcLang }) => srcLang === this.trackSelect.value)
      this.requestCaptions(track ?? null)
    }, { signal })
    this.pictureInPictureButton.addEventListener('click', () => this.togglePictureInPicture(), { signal })
    this.fullscreenButton.addEventListener('click', () => this.toggleFullscreen(), { signal })
    this.transcriptList.addEventListener('click', event => {
      const item = event.target instanceof Element && event.target.closest('button') ? event.target.closest('li') : null
      const cue = item && this.transcriptCues?.[[...this.transcriptList.children].indexOf(item)]
      if (cue) this.seekTo(cue.start)
    }, { signal })

    document.addEventListener('fullscreenchange', () => this.setFullscreen(document.fullscreenElement === this.root), { signal })
    video.addEventListener('webkitbeginfullscreen', () => { this.nativeSurface = true; this.setFullscreen(true) }, { signal })
    video.addEventListener('webkitendfullscreen', () => { this.nativeSurface = false; this.setFullscreen(false) }, { signal })
    video.addEventListener('enterpictureinpicture', () => { this.nativeSurface = true; this.sync() }, { signal })
    video.addEventListener('leavepictureinpicture', () => { this.nativeSurface = false; this.sync() }, { signal })
  }

  protected handleShortcut(key: string) {
    if (key === 'c' && this.tracks.length > 0) this.toggleCaptions()
    else if (key === 'f' && this.canFullscreen()) this.toggleFullscreen()
    else return false
    return true
  }

  protected syncExtras(options: VideoPlayerOptions, labels: VideoPlayerLabels) {
    const { video } = this
    const view = videoPlayerView(options)
    setAttribute(video, 'crossorigin', options.crossOrigin)
    setAttribute(video, 'poster', view.poster)
    video.playsInline = options.playsInline ?? true
    this.syncTracks(options, view)

    const track = this.currentTrack(options)
    const cues = track && this.cues.get(track.srcLang)
    setAttribute(this.root, 'data-captions', track ? 'on' : 'off')
    setAttribute(this.root, 'data-active-track', track?.srcLang)
    this.captionsButton.hidden = this.tracks.length === 0
    setAttribute(this.captionsButton, 'aria-pressed', String(Boolean(track)))
    setName(this.captionsButton, labels.captions)

    this.trackSelect.hidden = this.tracks.length < 2
    setAttribute(this.trackSelect, 'aria-label', labels.captionTrack)
    syncChildren(this.trackSelect, [{ srcLang: '', label: labels.captionsOff }, ...this.tracks], () => document.createElement('option'), (option, entry) => {
      setAttribute(option, 'value', entry.srcLang)
      setAttribute(option, 'lang', entry.srcLang || undefined)
      setText(option, entry.label)
    })
    this.trackSelect.value = track?.srcLang ?? ''

    // One of the two draws the captions: our box when the cues are known, the browser otherwise.
    const native = track && (!cues || this.nativeSurface)
    for (const element of video.querySelectorAll('track')) {
      // jsdom has no text tracks.
      if (element.track) element.track.mode = native && element.srclang === track.srcLang ? 'showing' : 'disabled'
    }
    setAttribute(this.captionBox, 'lang', track?.srcLang)

    const lang = track?.srcLang ?? ''
    if (this.shownLang !== undefined && this.shownLang !== lang) this.announce(track ? labels.trackSelected(track.label) : labels.captionsOff)
    this.shownLang = lang

    this.syncTranscript(options, labels)
    this.pictureInPictureButton.hidden = !this.canPictureInPicture()
    const inPicture = document.pictureInPictureElement === video
    setName(this.pictureInPictureButton, inPicture ? labels.exitPictureInPicture : labels.pictureInPicture)
    this.fullscreenButton.hidden = !this.canFullscreen()
    setName(this.fullscreenButton, this.fullscreen ? labels.exitFullscreen : labels.fullscreen)
    setIcon(this.fullscreenButton, this.fullscreen ? EXIT_FULLSCREEN_ICON : FULLSCREEN_ICON)
  }

  protected renderTime(time: number, options: VideoPlayerOptions) {
    const track = this.currentTrack(options)
    const text = track ? activeCaptionText(this.cues.get(track.srcLang) ?? [], time) : ''
    setText(this.captionBox, text)
    this.captionBox.hidden = !text
  }

  private syncTracks(options: VideoPlayerOptions, view: VideoPlayerView) {
    this.tracks = usableTracks(options.tracks)
    const key = JSON.stringify(this.tracks)
    if (key === this.tracksKey) return
    this.tracksKey = key
    this.cues.clear()
    for (const track of this.tracks) {
      const cues = track.cues ?? (track.vtt ? parseVttCues(track.vtt) : [])
      if (cues.length) this.cues.set(track.srcLang, cues)
    }
    syncChildren(this.video, view.tracks, () => document.createElement('track'), (element, track) => {
      setAttribute(element, 'kind', track.kind)
      setAttribute(element, 'srclang', track.srcLang)
      setAttribute(element, 'label', track.label)
      setAttribute(element, 'default', track.default ? '' : undefined)
      setAttribute(element, 'src', track.src)
    })
  }

  private syncTranscript(options: VideoPlayerOptions, labels: VideoPlayerLabels) {
    // The transcript stays useful while the captions are off.
    const track = this.preferredTrack(options)
    const cues = options.showTranscript && track ? this.cues.get(track.srcLang) : undefined
    this.transcript.hidden = !cues
    setText(this.transcriptSummary, labels.transcript)
    setAttribute(this.transcriptList, 'lang', track?.srcLang)
    if (cues === this.transcriptCues) return
    this.transcriptCues = cues
    syncChildren(this.transcriptList, cues ?? [], () => {
      const button = createButton('video-player-cue-btn')
      button.append(create('span', 'video-player-cue-time'), create('span', 'video-player-cue-text'))
      const item = document.createElement('li')
      item.append(button)
      return item
    }, (item, cue) => {
      setText(item.querySelector('.video-player-cue-time')!, formatMediaTime(cue.start))
      setText(item.querySelector('.video-player-cue-text')!, cue.text)
    })
  }

  /** The track to show when captions are on. */
  private preferredTrack(options: VideoPlayerOptions): VideoCaptionTrack | undefined {
    const { tracks } = this
    const pageLang = this.root.closest('[lang]')?.getAttribute('lang')?.split('-')[0]?.toLowerCase()
    return tracks.find(track => track.srcLang === (options.activeTrack ?? this.activeLang))
      ?? tracks.find(track => track.default)
      ?? tracks.find(track => track.srcLang.split('-')[0]!.toLowerCase() === pageLang)
      ?? tracks[0]
  }

  private currentTrack(options: VideoPlayerOptions): VideoCaptionTrack | undefined {
    return options.captionsEnabled ?? this.captionsEnabled ? this.preferredTrack(options) : undefined
  }

  private toggleCaptions() {
    const options = this.readOptions()
    this.requestCaptions(this.currentTrack(options) ? null : this.preferredTrack(options) ?? null)
  }

  private requestCaptions(track: VideoCaptionTrack | null) {
    const options = this.readOptions()
    if (options.captionsEnabled === undefined) this.captionsEnabled = Boolean(track)
    if (options.activeTrack === undefined && track) this.activeLang = track.srcLang
    this.sync()
    options.onCaptionsChange?.(Boolean(track), track)
  }

  private canFullscreen(): boolean {
    return document.fullscreenEnabled || typeof this.video.webkitEnterFullscreen === 'function'
  }

  private canPictureInPicture(): boolean {
    return Boolean(document.pictureInPictureEnabled) && !this.video.disablePictureInPicture
  }

  private setFullscreen(fullscreen: boolean) {
    if (fullscreen === this.fullscreen) return
    this.fullscreen = fullscreen
    this.sync()
    this.readOptions().onFullscreenChange?.(fullscreen)
  }

  // A refused request leaves the player as it is, and the change events say when one succeeds.
  private toggleFullscreen() {
    if (!document.fullscreenEnabled) this.video.webkitEnterFullscreen?.()
    else if (document.fullscreenElement === this.root) void document.exitFullscreen().catch(() => {})
    else void this.root.requestFullscreen().catch(() => {})
  }

  private togglePictureInPicture() {
    if (document.pictureInPictureElement === this.video) void document.exitPictureInPicture().catch(() => {})
    else void this.video.requestPictureInPicture().catch(() => {})
  }
}
