import '@umstack/core/css/voice-recorder'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { cls, connectVoiceRecorder, syncVoiceRecorder, VoiceRecorderState } from '@umstack/core'
import type {
  MediaDeviceProvider,
  Radius,
  ValidationBehavior,
  VoiceRecorderEngine,
  VoiceRecorderFactory,
  VoiceRecorderLabels,
  VoiceRecorderOptions,
  VoiceRecorderPhase,
  VoiceRecorderVariant,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export { formatRecordingDuration } from '@umstack/core'
export type { VoiceRecorderEngine, VoiceRecorderFactory, VoiceRecorderLabels, VoiceRecorderPhase, VoiceRecorderVariant }

let nextVoiceRecorderId = 0

@Component({
  selector: 'um-voice-recorder',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('voice-recorder', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-phase]="view().phase"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-file'" class="voice-recorder-label">{{ label() }}</label>
      }
      <div class="voice-recorder-panel">
        <div class="voice-recorder-meter">
          <span class="voice-recorder-indicator" aria-hidden="true"></span>
          <span class="voice-recorder-duration">{{ view().formattedDuration }}</span>
          <span class="voice-recorder-limit" [hidden]="!view().formattedMaxDuration">
            {{ view().formattedMaxDuration ? '/ ' + view().formattedMaxDuration : '' }}
          </span>
        </div>
        <p class="voice-recorder-empty" [hidden]="view().active || view().hasAudio">{{ view().labels.empty }}</p>
        <audio
          class="voice-recorder-audio"
          controls
          [attr.src]="view().src || null"
          [attr.aria-label]="view().labels.playbackLabel"
          [hidden]="view().active || !view().hasAudio"
        ></audio>
        <div class="voice-recorder-actions">
          <button type="button" class="voice-recorder-button" data-action="record" [hidden]="view().active || view().hasAudio" [disabled]="view().locked">
            {{ view().labels.record }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="pause" [hidden]="!view().recording || !view().canPause" [disabled]="view().locked">
            {{ view().labels.pause }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="resume" [hidden]="!view().paused || !view().canPause" [disabled]="view().locked">
            {{ view().labels.resume }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="stop" [hidden]="!view().active" [disabled]="view().locked">
            {{ view().labels.stop }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="rerecord" [hidden]="view().active || !view().hasAudio" [disabled]="view().locked">
            {{ view().labels.rerecord }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="upload" [disabled]="view().locked || view().active">
            {{ view().labels.uploadAudio }}
          </button>
          <button type="button" class="voice-recorder-button" data-action="remove" [hidden]="view().active || !view().hasAudio" [disabled]="view().locked">
            {{ view().labels.remove }}
          </button>
        </div>
      </div>
      <input
        [id]="id + '-file'"
        type="file"
        class="voice-recorder-file"
        [attr.data-name]="name() ?? null"
        [attr.accept]="view().accept"
        [attr.aria-label]="view().groupLabel ?? null"
        [attr.aria-labelledby]="view().groupLabelledby ?? null"
        [disabled]="disabled() ?? false"
        [required]="view().behavior === 'native' && view().inputRequired"
        [attr.aria-required]="view().behavior === 'aria' && view().inputRequired ? 'true' : null"
        [attr.aria-describedby]="view().describedBy ?? null"
        [attr.aria-invalid]="view().error ? 'true' : null"
      />
      <p [id]="id + '-device-error'" class="voice-recorder-device-error" role="alert" [hidden]="!view().deviceError">{{ view().deviceError }}</p>
      @if (description()) {
        <p [id]="id + '-description'" class="voice-recorder-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="voice-recorder-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="voice-recorder-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmVoiceRecorder {
  readonly value = input<File | null | undefined>(undefined)
  readonly defaultValue = input<File | null | undefined>(undefined)
  readonly src = input<string | undefined>(undefined)
  readonly maxDuration = input<number | undefined>(undefined)
  readonly maxSize = input<number | undefined>(undefined)
  readonly mimeType = input<string | undefined>(undefined)
  readonly accept = input<string | undefined>(undefined)
  readonly mediaProvider = input<MediaDeviceProvider | undefined>(undefined)
  readonly recorderFactory = input<VoiceRecorderFactory | undefined>(undefined)
  readonly labels = input<Partial<VoiceRecorderLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<VoiceRecorderVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<File | null>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-voice-recorder-${++nextVoiceRecorderId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: VoiceRecorderState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: VoiceRecorderOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      src: this.src(),
      maxDuration: this.maxDuration(),
      maxSize: this.maxSize(),
      mimeType: this.mimeType(),
      accept: this.accept(),
      mediaProvider: this.mediaProvider(),
      recorderFactory: this.recorderFactory(),
      labels: this.labels(),
      i18n: this.i18n(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new VoiceRecorderState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncVoiceRecorder(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectVoiceRecorder(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
