import '@umstack/core/css/audio-player'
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
import { AudioPlayerController, audioPlayerView, cls } from '@umstack/core'
import type { AudioMarker, AudioPlayerLabels, AudioPlayerOptions } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { AudioMarker, AudioPlayerLabels }

@Component({
  selector: 'um-audio-player',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section #rootEl [class]="cls('audio-player', class())" [attr.aria-label]="view().label">
      @let first = initial();
      @if (first.title || first.subtitle) {
        <div class="audio-player-header">
          @if (first.title) {
            <p class="audio-player-title">{{ first.title }}</p>
          }
          @if (first.subtitle) {
            <p class="audio-player-subtitle">{{ first.subtitle }}</p>
          }
        </div>
      }
      <audio class="audio-player-media" controls [attr.preload]="first.preload" [attr.src]="first.src"></audio>
    </section>
  `,
})
export class UmAudioPlayer {
  readonly src = input.required<string>()
  readonly title = input<string | undefined>(undefined)
  readonly subtitle = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly duration = input<number | undefined>(undefined)
  readonly playbackRate = input<number | undefined>(undefined)
  readonly defaultPlaybackRate = input<number | undefined>(undefined)
  readonly playbackRates = input<readonly number[] | undefined>(undefined)
  readonly markers = input<readonly AudioMarker[] | undefined>(undefined)
  readonly currentTime = input<number | undefined>(undefined)
  readonly preload = input<'none' | 'metadata' | 'auto' | undefined>(undefined)
  readonly loop = input<boolean | undefined>(undefined)
  readonly muted = input<boolean | undefined>(undefined)
  readonly defaultMuted = input<boolean | undefined>(undefined)
  readonly skipSeconds = input<number | undefined>(undefined)
  readonly labels = input<Partial<AudioPlayerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly playChange = output<boolean>()
  readonly timeChange = output<number>()
  readonly playbackRateChange = output<number>()
  readonly mutedChange = output<boolean>()
  readonly markerSelect = output<{ marker: AudioMarker; index: number }>()
  readonly mediaError = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly options = computed<AudioPlayerOptions>(() => ({
    src: this.src(),
    title: this.title(),
    subtitle: this.subtitle(),
    label: this.label(),
    duration: this.duration(),
    playbackRate: this.playbackRate(),
    defaultPlaybackRate: this.defaultPlaybackRate(),
    playbackRates: this.playbackRates(),
    markers: this.markers(),
    currentTime: this.currentTime(),
    preload: this.preload(),
    loop: this.loop(),
    muted: this.muted(),
    defaultMuted: this.defaultMuted(),
    skipSeconds: this.skipSeconds(),
    labels: this.labels(),
    i18n: this.i18n(),
    onPlayChange: playing => this.playChange.emit(playing),
    onTimeChange: time => this.timeChange.emit(time),
    onPlaybackRateChange: rate => this.playbackRateChange.emit(rate),
    onMutedChange: muted => this.mutedChange.emit(muted),
    onMarkerSelect: (marker, index) => this.markerSelect.emit({ marker, index }),
    onError: message => this.mediaError.emit(message),
  }))
  protected readonly view = computed(() => audioPlayerView(this.options()))
  // The first render only, also on the server. After that the controller owns everything inside the root.
  protected readonly initial = computed(() => untracked(() => this.view()))
  private controller: AudioPlayerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new AudioPlayerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
