import type { I18nContextValue } from './i18n/context.js'
import { inlineArrowStep } from './direction.js'
import { pressedKey } from './hotkey.js'
import { adopt, create, createButton, setAttribute, setIcon, setName, setText } from './media-dom.js'
import { clampMediaTime, formatMediaTime, normalizePlaybackRates, safeMediaUrl } from './media-time.js'

export interface MediaPlayerLabels {
  player: string
  play: string
  pause: string
  seek: string
  mute: string
  unmute: string
  volume: string
  speed: string
  timeDisplay: (current: string, total: string) => string
  /** Announced when the media keeps the listener waiting. */
  loading: string
  /** Shown when the browser refuses to start playback. */
  playBlocked: string
  loadError: string
}

export interface MediaPlayerOptions {
  src: string
  title?: string
  /** Accessible name of the player region. */
  label?: string
  /** Known duration in seconds before media metadata loads. */
  duration?: number
  /** Controlled playback speed multiplier (e.g. 1, 1.5). */
  playbackRate?: number
  /** Initial playback speed when uncontrolled (default 1). */
  defaultPlaybackRate?: number
  /** Available playback speed multipliers. */
  playbackRates?: readonly number[]
  preload?: 'none' | 'metadata' | 'auto'
  loop?: boolean
  /** Controlled muted state. */
  muted?: boolean
  defaultMuted?: boolean
  onPlayChange?: (playing: boolean) => void
  onTimeChange?: (time: number) => void
  onPlaybackRateChange?: (rate: number) => void
  onMutedChange?: (muted: boolean) => void
  /** Receives the message shown when loading fails or the browser refuses to play. */
  onError?: (message: string) => void
  /** Language context. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const PLAY_ICON = 'M7 5l12 7-12 7V5z'
const PAUSE_ICON = 'M7 5h3v14H7zM14 5h3v14h-3z'
const VOLUME_ICON = 'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7'
const MUTED_ICON = 'M11 5L6 9H3v6h3l5 4V5zM22 9l-6 6M16 9l6 6'

/** Seconds an arrow key moves. */
const arrowSeconds = 5
/** Short waits, such as after a seek, are not worth an announcement. */
const loadingDelay = 1000

type Problem = 'failed' | 'blocked'

/** Playback, seeking, speed, volume, errors, and shortcuts shared by AudioPlayer and VideoPlayer. */
export abstract class MediaPlayerController<Options extends MediaPlayerOptions, Labels extends MediaPlayerLabels> {
  protected abort: AbortController | undefined
  protected media!: HTMLMediaElement
  protected controls!: HTMLDivElement
  protected seekWrap!: HTMLDivElement
  protected volumeWrap!: HTMLDivElement
  protected speedSelect!: HTMLSelectElement
  protected time!: HTMLSpanElement
  private playButton!: HTMLButtonElement
  private seekInput!: HTMLInputElement
  private muteButton!: HTMLButtonElement
  private volumeInput!: HTMLInputElement
  private error!: HTMLParagraphElement
  private status!: HTMLParagraphElement

  private built = false
  /** False when the adapter names the root, where the application may replace the name. */
  private namesRoot = false
  private playing = false
  private position = 0
  /** The owner's last `currentTime`, to tell a new value from a repeated render. */
  private ownerTime: number | undefined
  /** The time last given to the owner by playback itself. */
  private reportedTime: number | undefined
  private rate = 1
  private muted = false
  private problem: Problem | undefined
  private loadingTimer: ReturnType<typeof setTimeout> | undefined

  constructor(
    protected readonly root: HTMLElement,
    protected readonly readOptions: () => Options,
    private readonly name: 'audio-player' | 'video-player',
  ) {}

  protected abstract labels(options: Options): Labels
  /** Creates or takes over the media element and what stands before the controls. */
  protected abstract buildMedia(): HTMLMediaElement
  /** Adds the controls and panels of one player. */
  protected abstract buildExtras(options: Options): void
  protected abstract listenExtras(signal: AbortSignal): void
  protected abstract syncExtras(options: Options, labels: Labels): void
  /** Runs on every time change, several times a second during playback. */
  protected abstract renderTime(time: number, options: Options): void
  /** Handles a shortcut that only one player has. */
  protected abstract handleShortcut(key: string): boolean
  /** The owner's time, for a player that offers it. */
  protected controlledTime(_options: Options): number | undefined { return undefined }

  connect() {
    if (this.abort) return
    this.abort = new AbortController()
    if (!this.built) this.build()
    this.listen(this.abort.signal)
    // The server-rendered element has native controls, so it may already play or have failed.
    this.playing = !this.media.paused
    this.position = this.media.currentTime
    if (this.media.error) this.problem = 'failed'
    this.media.controls = false
    this.sync()
  }

  disconnect() {
    // A detached media element plays on.
    if (!this.media?.paused) this.media?.pause()
    this.setLoading(false)
    this.abort?.abort()
    this.abort = undefined
  }

  sync() {
    if (!this.abort) return
    const options = this.readOptions()
    const labels = this.labels(options)
    const { media } = this
    if (this.namesRoot) setAttribute(this.root, 'aria-label', options.label ?? options.title ?? labels.player)

    setAttribute(media, 'preload', options.preload ?? 'metadata')
    media.loop = Boolean(options.loop)
    this.syncSource(options)
    // Loading another file sets the speed back to the default one.
    const rate = this.currentRate(options)
    if (media.defaultPlaybackRate !== rate) media.defaultPlaybackRate = rate
    if (media.playbackRate !== rate) media.playbackRate = rate
    media.muted = this.isMuted(options)
    this.syncOwnerTime(options)

    const rates = normalizePlaybackRates(options.playbackRates)
    if (!rates.includes(rate)) rates.push(rate)
    rates.sort((a, b) => a - b)
    if (rates.join() !== Array.from(this.speedSelect.options, option => option.value).join()) {
      this.speedSelect.replaceChildren(...rates.map(value => new Option(`${value}×`, String(value))))
    }
    this.speedSelect.value = String(rate)
    setAttribute(this.speedSelect, 'aria-label', labels.speed)
    setAttribute(this.seekInput, 'aria-label', labels.seek)
    setAttribute(this.volumeInput, 'aria-label', labels.volume)

    this.syncExtras(options, labels)
    this.renderPlaying(labels)
    this.renderProblem(options, labels)
    this.renderVolume(options, labels)
    this.renderProgress(options, labels)
  }

  private build() {
    this.built = true
    this.namesRoot = !this.root.hasAttribute('aria-label')
    const options = this.readOptions()
    this.rate = options.defaultPlaybackRate && options.defaultPlaybackRate > 0 ? options.defaultPlaybackRate : 1
    this.muted = Boolean(options.defaultMuted)
    const { name } = this
    this.media = this.buildMedia()

    this.playButton = createButton(`${name}-btn ${name}-play`, PLAY_ICON)
    this.seekWrap = create('div', `${name}-seek-wrap`)
    this.seekInput = adopt(this.seekWrap, 'input', `${name}-seek`)
    Object.assign(this.seekInput, { type: 'range', min: '0', max: '0', step: '0.1', value: '0' })
    this.time = create('span', `${name}-time`)
    this.volumeWrap = create('div', `${name}-volume-wrap`)
    this.muteButton = createButton(`${name}-btn ${name}-mute`, VOLUME_ICON)
    this.volumeInput = create('input', `${name}-volume`)
    Object.assign(this.volumeInput, { type: 'range', min: '0', max: '1', step: '0.05', value: '1' })
    this.volumeWrap.append(this.muteButton, this.volumeInput)
    this.speedSelect = create('select', `${name}-speed`)
    this.controls = create('div', `${name}-controls`)
    this.controls.append(this.playButton, this.seekWrap, this.time, this.speedSelect, this.volumeWrap)
    this.root.append(this.controls)

    this.buildExtras(options)

    this.error = create('p', `${name}-error`)
    this.error.setAttribute('role', 'alert')
    this.status = create('p', `${name}-status`)
    this.status.setAttribute('role', 'status')
    this.root.append(this.error, this.status)
  }

  private listen(signal: AbortSignal) {
    const { media } = this
    const on = (type: string, listener: () => void) => media.addEventListener(type, listener, { signal })
    // The buttons only ask. These events say what happened, also when a media key or another script did it.
    on('play', () => {
      this.setProblem(undefined)
      this.setPlaying(true)
      if (media.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) this.setLoading(true)
    })
    for (const type of ['pause', 'ended']) on(type, () => { this.setPlaying(false); this.setLoading(false) })
    on('emptied', () => {
      this.position = 0
      this.reportedTime = undefined
      this.setPlaying(false)
      this.setLoading(false)
    })
    on('waiting', () => this.setLoading(true))
    for (const type of ['playing', 'canplay']) on(type, () => this.setLoading(false))
    on('loadedmetadata', () => {
      this.setProblem(undefined)
      this.sync()
    })
    on('durationchange', () => this.sync())
    on('timeupdate', () => {
      const time = this.position = this.reportedTime = media.currentTime
      this.updateProgress()
      this.readOptions().onTimeChange?.(time)
    })
    on('volumechange', () => {
      // Hardware keys and native full-screen controls also change these.
      if (media.muted !== this.isMuted(this.readOptions())) this.requestMuted(media.muted)
      this.updateVolume()
    })
    on('error', () => {
      this.setLoading(false)
      this.setPlaying(false)
      this.setProblem('failed')
    })

    this.playButton.addEventListener('click', () => this.togglePlay(), { signal })
    this.seekInput.addEventListener('input', () => this.seekTo(this.seekInput.valueAsNumber), { signal })
    this.muteButton.addEventListener('click', () => this.toggleMuted(), { signal })
    this.volumeInput.addEventListener('input', () => {
      const volume = this.volumeInput.valueAsNumber
      media.volume = volume
      if (volume > 0) this.requestMuted(false)
      this.updateVolume()
    }, { signal })
    this.speedSelect.addEventListener('change', () => {
      const rate = Number(this.speedSelect.value)
      const options = this.readOptions()
      if (options.playbackRate === undefined) this.rate = rate
      this.sync()
      options.onPlaybackRateChange?.(rate)
    }, { signal })
    this.root.addEventListener('keydown', event => this.handleKey(event), { signal })
    this.listenExtras(signal)
  }

  // The listener sits on the player, so typing elsewhere and other players never reach it.
  private handleKey(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return
    const { target } = event
    // Letters pick an option in a select.
    if (target instanceof HTMLSelectElement) return
    const step = inlineArrowStep(event.key, this.root)
      // A range moves by its own step, which is a tenth of a second here.
      ?? (target === this.seekInput ? { ArrowUp: 1, ArrowDown: -1 }[event.key] : undefined)
    if (step !== undefined) {
      if (target === this.volumeInput) return
      event.preventDefault()
      this.seekBy(step * arrowSeconds)
      return
    }
    const key = pressedKey(event)
    // Space presses the focused button by itself.
    if (key === ' ' && target instanceof Element && target.closest('button, summary')) return
    const toggles = key === ' ' || key === 'k' || key === 'm'
    // A held key must not switch back and forth.
    if (toggles && !event.repeat) key === 'm' ? this.toggleMuted() : this.togglePlay()
    if (toggles || (event.repeat ? false : this.handleShortcut(key))) event.preventDefault()
  }

  protected togglePlay() {
    const { media } = this
    if (!media.paused) {
      media.pause()
      return
    }
    if (!media.getAttribute('src')) return
    // After an error the element does not try again by itself.
    if (this.problem === 'failed') media.load()
    media.play().catch((reason: unknown) => {
      if (!this.abort || !(reason instanceof DOMException)) return
      // A pause or another file came first.
      if (reason.name === 'AbortError') return
      this.setLoading(false)
      this.setPlaying(!media.paused)
      this.setProblem(reason.name === 'NotAllowedError' ? 'blocked' : 'failed')
    })
  }

  protected seekBy(seconds: number) {
    this.seekTo(this.currentTime() + seconds)
  }

  protected seekTo(target: number) {
    const options = this.readOptions()
    const time = clampMediaTime(target, this.duration(options))
    if (this.controlledTime(options) === undefined) {
      this.position = time
      this.media.currentTime = time
    }
    this.renderProgress(options, this.labels(options), true)
    options.onTimeChange?.(time)
  }

  protected currentTime(options: Options = this.readOptions()): number {
    return Math.max(0, this.controlledTime(options) ?? this.position)
  }

  /** Known length in seconds, or 0 while it is unknown. */
  protected duration(options: Options = this.readOptions()): number {
    const { duration } = this.media
    if (Number.isFinite(duration) && duration > 0) return duration
    return options.duration && Number.isFinite(options.duration) && options.duration > 0 ? options.duration : 0
  }

  protected announce(text: string) {
    this.status.textContent = text
  }

  private currentRate(options: Options): number {
    const { playbackRate } = options
    return playbackRate !== undefined && Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : this.rate
  }

  private isMuted(options: Options): boolean {
    return options.muted ?? this.muted
  }

  private toggleMuted() {
    const silent = this.isMuted(this.readOptions()) || this.media.volume === 0
    if (silent && this.media.volume === 0) this.media.volume = 1
    this.requestMuted(!silent)
    this.updateVolume()
  }

  private requestMuted(muted: boolean) {
    const options = this.readOptions()
    if (muted === this.isMuted(options)) return
    if (options.muted === undefined) this.muted = muted
    this.media.muted = this.isMuted(options)
    options.onMutedChange?.(muted)
  }

  private syncSource(options: Options) {
    const { media } = this
    const source = safeMediaUrl(options.src)
    if (source === (media.getAttribute('src') ?? undefined)) {
      if (!source) this.problem = options.src?.trim() ? 'failed' : undefined
      return
    }
    this.position = 0
    this.reportedTime = this.ownerTime = undefined
    // An address that is not allowed never reaches the element, so it reports nothing.
    this.problem = !source && options.src?.trim() ? 'failed' : undefined
    setAttribute(media, 'src', source)
    // Without this the old file plays on.
    if (!source) media.load()
  }

  private syncOwnerTime(options: Options) {
    const time = this.controlledTime(options)
    if (time === undefined || time === this.ownerTime) return
    this.ownerTime = time
    // The owner repeats the time that playback reported. Playback has moved on, so seeking there would stutter.
    if (time === this.reportedTime || Math.abs(this.media.currentTime - time) < 0.25) return
    this.media.currentTime = clampMediaTime(time, this.duration(options))
  }

  private setPlaying(playing: boolean) {
    if (playing === this.playing) return
    this.playing = playing
    const options = this.readOptions()
    const labels = this.labels(options)
    this.renderPlaying(labels)
    this.renderProgress(options, labels)
    options.onPlayChange?.(playing)
  }

  private setLoading(loading: boolean) {
    if (loading === (this.loadingTimer !== undefined)) return
    if (loading) {
      this.loadingTimer = setTimeout(() => {
        this.root.dataset.loading = 'true'
        this.announce(this.labels(this.readOptions()).loading)
      }, loadingDelay)
      return
    }
    clearTimeout(this.loadingTimer)
    this.loadingTimer = undefined
    if (!this.root.dataset.loading) return
    delete this.root.dataset.loading
    this.announce('')
  }

  private setProblem(problem: Problem | undefined) {
    if (problem === this.problem) return
    this.problem = problem
    const options = this.readOptions()
    const labels = this.labels(options)
    this.renderProblem(options, labels)
    if (problem) options.onError?.(problem === 'blocked' ? labels.playBlocked : labels.loadError)
  }

  private updateVolume() {
    const options = this.readOptions()
    this.renderVolume(options, this.labels(options))
  }

  private updateProgress() {
    const options = this.readOptions()
    this.renderProgress(options, this.labels(options))
  }

  private renderPlaying(labels: Labels) {
    setAttribute(this.root, 'data-playing', String(this.playing))
    setName(this.playButton, this.playing ? labels.pause : labels.play)
    setIcon(this.playButton, this.playing ? PAUSE_ICON : PLAY_ICON)
  }

  private renderProblem(options: Options, labels: Labels) {
    const { problem } = this
    this.playButton.disabled = !safeMediaUrl(options.src)
    setAttribute(this.root, 'data-status', problem === 'failed' ? 'error' : problem)
    setText(this.error, problem ? problem === 'blocked' ? labels.playBlocked : labels.loadError : '')
    this.error.hidden = !problem
  }

  private renderVolume(options: Options, labels: Labels) {
    const silent = this.isMuted(options) || this.media.volume === 0
    setName(this.muteButton, silent ? labels.unmute : labels.mute)
    setIcon(this.muteButton, silent ? MUTED_ICON : VOLUME_ICON)
    this.volumeInput.value = silent ? '0' : String(this.media.volume)
  }

  private renderProgress(options: Options, labels: Labels, moved = false) {
    const duration = this.duration(options)
    const time = this.currentTime(options)
    const current = formatMediaTime(time)
    const total = formatMediaTime(duration)
    setText(this.time, duration ? `${current} / ${total}` : current)
    setAttribute(this.seekInput, 'max', duration)
    this.seekInput.disabled = !duration
    this.seekInput.value = String(time)
    // Screen readers read a focused slider again whenever its text changes. While the media plays, only the
    // listener's own moves may do that.
    if (moved || !this.playing || document.activeElement !== this.seekInput) {
      setAttribute(this.seekInput, 'aria-valuetext', duration ? labels.timeDisplay(current, total) : current)
    }
    this.renderTime(time, options)
  }
}
