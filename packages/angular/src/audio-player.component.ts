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
import { AudioPlayerController, cls } from '@umstack/core'
import type { AudioMarker, AudioPlayerLabels, AudioPlayerOptions } from '@umstack/core'

export type { AudioMarker, AudioPlayerLabels }

@Component({
  selector: 'um-audio-player',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('audio-player', class())" [attr.aria-label]="(label() ?? title()) ?? null"></section>`,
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
  readonly markerSelect = output<{ marker: AudioMarker; index: number }>()
  readonly mediaError = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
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
    onPlayChange: playing => this.playChange.emit(playing),
    onTimeChange: time => this.timeChange.emit(time),
    onPlaybackRateChange: rate => this.playbackRateChange.emit(rate),
    onMarkerSelect: (marker, index) => this.markerSelect.emit({ marker, index }),
    onError: message => this.mediaError.emit(message),
  }))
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
