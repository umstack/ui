import { defaultI18nContext } from './i18n/context.js'
import type { I18nContextValue } from './i18n/context.js'
import { adopt, create, createButton, setAttribute, setName, setText, syncChildren } from './media-dom.js'
import { MediaPlayerController } from './media-player.js'
import type { MediaPlayerLabels, MediaPlayerOptions } from './media-player.js'
import { activeMarkerIndex, formatMediaTime, safeMediaUrl } from './media-time.js'

export interface AudioMarker {
  /** Timestamp in seconds (>= 0). */
  time: number
  /** Short chapter or bookmark title. */
  label: string
}

export interface AudioPlayerLabels extends MediaPlayerLabels {
  skipBack: (seconds: number) => string
  skipForward: (seconds: number) => string
  markers: string
  /** Spoken name of a time mark. Keep the visible order, time then label, so that voice control finds the button. */
  markerAt: (label: string, time: string) => string
  jumpedToMarker: (label: string, time: string) => string
}

export interface AudioPlayerOptions extends MediaPlayerOptions {
  /** Secondary metadata such as speaker, course, or artist. */
  subtitle?: string
  /** Time marks / chapters shown along the timeline and as quick-jump buttons. */
  markers?: readonly AudioMarker[]
  /** Controlled current playback time in seconds. Give back the value of `onTimeChange` unchanged. */
  currentTime?: number
  /** Seconds skipped by the back/forward buttons (default 10). */
  skipSeconds?: number
  onMarkerSelect?: (marker: AudioMarker, index: number) => void
  labels?: Partial<AudioPlayerLabels>
}

export function audioPlayerLabels(labels?: Partial<AudioPlayerLabels>, i18n: I18nContextValue = defaultI18nContext()): AudioPlayerLabels {
  const { t } = i18n
  return {
    player: t('audioPlayer.player', 'Audio player'),
    play: t('mediaPlayer.play', 'Play'),
    pause: t('mediaPlayer.pause', 'Pause'),
    seek: t('audioPlayer.seek', 'Seek timeline'),
    skipBack: count => t('audioPlayer.skipBack', { one: 'Skip back {count} second', other: 'Skip back {count} seconds' }, { count }),
    skipForward: count => t('audioPlayer.skipForward', { one: 'Skip forward {count} second', other: 'Skip forward {count} seconds' }, { count }),
    mute: t('mediaPlayer.mute', 'Mute'),
    unmute: t('mediaPlayer.unmute', 'Unmute'),
    volume: t('mediaPlayer.volume', 'Volume'),
    speed: t('mediaPlayer.speed', 'Playback speed'),
    markers: t('audioPlayer.markers', 'Time marks'),
    markerAt: (label, time) => t('audioPlayer.markerAt', '{time} {label}', { label, time }),
    jumpedToMarker: (label, time) => t('audioPlayer.jumpedToMarker', 'Jumped to {label} at {time}', { label, time }),
    timeDisplay: (current, total) => t('mediaPlayer.timeDisplay', '{current} of {total}', { current, total }),
    loading: t('mediaPlayer.loading', 'Loading…'),
    playBlocked: t('mediaPlayer.playBlocked', 'The browser did not start playback. Press Play again.'),
    loadError: t('audioPlayer.loadError', 'This audio file could not be played. Check your connection and press Play again.'),
    ...labels,
  }
}

/** Returns markers with valid finite times >= 0 sorted chronologically. */
export function sortAudioMarkers(markers?: readonly AudioMarker[]): AudioMarker[] {
  if (!markers || markers.length === 0) return []
  return markers
    .filter(marker => Number.isFinite(marker.time) && marker.time >= 0 && Boolean(marker.label))
    .map(marker => ({ time: marker.time, label: marker.label }))
    .sort((a, b) => a.time - b.time)
}

export interface AudioPlayerView {
  label: string
  src: string | undefined
  preload: 'none' | 'metadata' | 'auto'
  title: string
  subtitle: string
}

/** The audio element and header, without a DOM, so that adapters can render them on the server. */
export function audioPlayerView(options: AudioPlayerOptions): AudioPlayerView {
  return {
    label: options.label ?? options.title ?? audioPlayerLabels(options.labels, options.i18n).player,
    src: safeMediaUrl(options.src),
    preload: options.preload ?? 'metadata',
    title: options.title ?? '',
    subtitle: options.subtitle ?? '',
  }
}

const SKIP_BACK_ICON = 'M11 17l-5-5 5-5M18 17l-5-5 5-5'
const SKIP_FORWARD_ICON = 'M13 17l5-5-5-5M6 17l5-5-5-5'

/** Native `<audio>` playback with speed control and time marks. */
export class AudioPlayerController extends MediaPlayerController<AudioPlayerOptions, AudioPlayerLabels> {
  private sortedMarkers: AudioMarker[] = []
  private header!: HTMLDivElement
  private titleText!: HTMLParagraphElement
  private subtitleText!: HTMLParagraphElement
  private skipBackButton!: HTMLButtonElement
  private skipForwardButton!: HTMLButtonElement
  private ticks!: HTMLDivElement
  private markersNav!: HTMLElement
  private markersList!: HTMLOListElement

  constructor(root: HTMLElement, readOptions: () => AudioPlayerOptions) {
    super(root, readOptions, 'audio-player')
  }

  protected labels(options: AudioPlayerOptions) { return audioPlayerLabels(options.labels, options.i18n) }

  protected override controlledTime(options: AudioPlayerOptions) {
    return Number.isFinite(options.currentTime) ? options.currentTime : undefined
  }

  protected buildMedia() {
    const audio = adopt(this.root, 'audio', 'audio-player-media')
    this.header = adopt(this.root, 'div', 'audio-player-header')
    this.titleText = adopt(this.header, 'p', 'audio-player-title')
    this.subtitleText = adopt(this.header, 'p', 'audio-player-subtitle')
    return audio
  }

  protected buildExtras() {
    this.skipBackButton = createButton('audio-player-btn audio-player-skip-back', SKIP_BACK_ICON, 'um-mirror-rtl')
    this.skipForwardButton = createButton('audio-player-btn audio-player-skip-forward', SKIP_FORWARD_ICON, 'um-mirror-rtl')
    this.seekWrap.before(this.skipBackButton, this.skipForwardButton)
    this.ticks = create('div', 'audio-player-ticks')
    this.ticks.setAttribute('aria-hidden', 'true')
    this.seekWrap.prepend(this.ticks)
    this.markersNav = create('nav', 'audio-player-markers-nav')
    this.markersList = create('ol', 'audio-player-markers')
    this.markersList.setAttribute('role', 'list')
    this.markersNav.append(this.markersList)
    this.root.append(this.markersNav)
  }

  protected listenExtras(signal: AbortSignal) {
    this.skipBackButton.addEventListener('click', () => this.seekBy(-this.skipSeconds()), { signal })
    this.skipForwardButton.addEventListener('click', () => this.seekBy(this.skipSeconds()), { signal })
    this.markersList.addEventListener('click', event => {
      const item = event.target instanceof Element && event.target.closest('button') ? event.target.closest('li') : null
      if (!item) return
      const index = [...this.markersList.children].indexOf(item)
      const marker = this.sortedMarkers[index]
      if (!marker) return
      const options = this.readOptions()
      this.seekTo(marker.time)
      this.announce(this.labels(options).jumpedToMarker(marker.label, formatMediaTime(marker.time)))
      options.onMarkerSelect?.(marker, index)
    }, { signal })
  }

  protected handleShortcut(key: string) {
    if (key !== 'j' && key !== 'l') return false
    this.seekBy(key === 'j' ? -this.skipSeconds() : this.skipSeconds())
    return true
  }

  protected syncExtras(options: AudioPlayerOptions, labels: AudioPlayerLabels) {
    const view = audioPlayerView(options)
    setText(this.titleText, view.title)
    this.titleText.hidden = !view.title
    setText(this.subtitleText, view.subtitle)
    this.subtitleText.hidden = !view.subtitle
    this.header.hidden = !view.title && !view.subtitle
    setName(this.skipBackButton, labels.skipBack(this.skipSeconds(options)))
    setName(this.skipForwardButton, labels.skipForward(this.skipSeconds(options)))

    this.sortedMarkers = sortAudioMarkers(options.markers)
    // Several players on one page need different names for their navigation.
    setAttribute(this.markersNav, 'aria-label', options.title ? `${labels.markers}: ${options.title}` : labels.markers)
    this.markersNav.hidden = this.sortedMarkers.length === 0
    syncChildren(this.markersList, this.sortedMarkers, () => {
      const button = createButton('audio-player-marker')
      button.append(create('span', 'audio-player-marker-time'), create('span', 'audio-player-marker-label'))
      const item = document.createElement('li')
      item.append(button)
      return item
    }, (item, marker) => {
      const time = formatMediaTime(marker.time)
      setAttribute(item.firstElementChild!, 'aria-label', labels.markerAt(marker.label, time))
      setText(item.querySelector('.audio-player-marker-time')!, time)
      setText(item.querySelector('.audio-player-marker-label')!, marker.label)
    })
    const duration = this.duration(options)
    const visible = this.sortedMarkers.filter(marker => marker.time <= duration)
    syncChildren(this.ticks, visible, () => create('span', 'audio-player-tick'), (tick, marker) => {
      tick.style.setProperty('--audio-marker-pos', `${marker.time / duration * 100}%`)
    })
  }

  protected renderTime(time: number) {
    const active = activeMarkerIndex(this.sortedMarkers, time)
    Array.from(this.markersList.children).forEach((item, index) => {
      setAttribute(item.firstElementChild!, 'aria-current', index === active ? 'true' : undefined)
    })
  }

  private skipSeconds({ skipSeconds } = this.readOptions()): number {
    return skipSeconds && skipSeconds > 0 ? skipSeconds : 10
  }
}
