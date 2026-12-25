import '@umstack/core/css/video-player'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, VideoPlayerController, videoPlayerView } from '@umstack/core'
import type { VideoCaptionTrack, VideoPlayerLabels, VideoPlayerOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { VideoCaptionTrack, VideoPlayerLabels }

@Component({
  selector: 'um-video-player',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section #rootEl [class]="cls('video-player', class())" [attr.aria-label]="view().label">
      @let first = initial();
      <div class="video-player-stage">
        <video
          class="video-player-media"
          controls
          [attr.playsinline]="first.playsInline === false ? null : ''"
          [attr.preload]="first.preload"
          [attr.poster]="first.poster"
          [attr.crossorigin]="first.crossOrigin"
          [attr.src]="first.src"
        >
          @for (track of first.tracks; track $index) {
            <track
              [attr.kind]="track.kind"
              [attr.srclang]="track.srcLang"
              [attr.label]="track.label"
              [attr.src]="track.src"
              [attr.default]="track.default ? '' : null"
            />
          }
        </video>
      </div>
    </section>
  `,
})
export class UmVideoPlayer {
  readonly src = input.required<string>()
  readonly poster = input<string | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly tracks = input<readonly VideoCaptionTrack[] | undefined>(undefined)
  readonly captionsEnabled = input<boolean | undefined>(undefined)
  readonly defaultCaptionsEnabled = input<boolean | undefined>(undefined)
  readonly activeTrack = input<string | undefined>(undefined)
  readonly defaultActiveTrack = input<string | undefined>(undefined)
  readonly duration = input<number | undefined>(undefined)
  readonly playbackRate = input<number | undefined>(undefined)
  readonly defaultPlaybackRate = input<number | undefined>(undefined)
  readonly playbackRates = input<readonly number[] | undefined>(undefined)
  readonly preload = input<'none' | 'metadata' | 'auto' | undefined>(undefined)
  readonly loop = input<boolean | undefined>(undefined)
  readonly muted = input<boolean | undefined>(undefined)
  readonly defaultMuted = input<boolean | undefined>(undefined)
  readonly crossOrigin = input<'anonymous' | 'use-credentials' | undefined>(undefined)
  readonly playsInline = input<boolean | undefined>(undefined)
  readonly showTranscript = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<VideoPlayerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly playChange = output<boolean>()
  readonly timeChange = output<number>()
  readonly captionsChange = output<{ enabled: boolean; track: VideoCaptionTrack | null }>()
  readonly playbackRateChange = output<number>()
  readonly mutedChange = output<boolean>()
  readonly fullscreenChange = output<boolean>()
  readonly mediaError = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<VideoPlayerOptions>(() => ({
    src: this.src(),
    poster: this.poster(),
    title: this.title(),
    label: this.label(),
    tracks: this.tracks(),
    captionsEnabled: this.captionsEnabled(),
    defaultCaptionsEnabled: this.defaultCaptionsEnabled(),
    activeTrack: this.activeTrack(),
    defaultActiveTrack: this.defaultActiveTrack(),
    duration: this.duration(),
    playbackRate: this.playbackRate(),
    defaultPlaybackRate: this.defaultPlaybackRate(),
    playbackRates: this.playbackRates(),
    preload: this.preload(),
    loop: this.loop(),
    muted: this.muted(),
    defaultMuted: this.defaultMuted(),
    crossOrigin: this.crossOrigin(),
    playsInline: this.playsInline(),
    showTranscript: this.showTranscript(),
    labels: this.labels(),
    i18n: this.i18n(),
    onPlayChange: playing => this.playChange.emit(playing),
    onTimeChange: time => this.timeChange.emit(time),
    onCaptionsChange: (enabled, track) => this.captionsChange.emit({ enabled, track }),
    onPlaybackRateChange: rate => this.playbackRateChange.emit(rate),
    onMutedChange: muted => this.mutedChange.emit(muted),
    onFullscreenChange: fullscreen => this.fullscreenChange.emit(fullscreen),
    onError: message => this.mediaError.emit(message),
  }))
  protected readonly view = computed(() => videoPlayerView(this.options()))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  protected readonly initial = computed(() => untracked(() => ({ ...this.view(), playsInline: this.playsInline(), crossOrigin: this.crossOrigin() })))
  private controller: VideoPlayerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new VideoPlayerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
