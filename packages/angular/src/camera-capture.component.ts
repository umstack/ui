import '@umstack/core/css/camera-capture'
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
import { CameraCaptureState, cls, connectCameraCapture, syncCameraCapture } from '@umstack/core'
import type {
  CameraCaptureLabels,
  CameraCaptureOptions,
  CameraCapturePhase,
  CameraCaptureVariant,
  CameraFacingMode,
  MediaDeviceProvider,
  Radius,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export { redrawPicture } from '@umstack/core'
export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode }

let nextCameraCaptureId = 0

@Component({
  selector: 'um-camera-capture',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('camera-capture', class())"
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
        <label [id]="id + '-label'" [for]="id + '-file'" class="camera-capture-label">{{ label() }}</label>
      }
      <div class="camera-capture-stage">
        <video class="camera-capture-video" playsinline muted autoplay [attr.aria-label]="view().labels.livePreviewLabel" [hidden]="!view().cameraActive"></video>
        <img class="camera-capture-preview" [attr.src]="view().src || null" [alt]="view().labels.previewAlt" [hidden]="!view().showPreview" />
        <p class="camera-capture-empty" [hidden]="view().cameraActive || view().showPreview">{{ view().emptyText }}</p>
      </div>
      <div class="camera-capture-actions">
        <button type="button" class="camera-capture-button" data-action="open" [hidden]="view().cameraActive || view().hasPhoto" [disabled]="view().locked" [attr.aria-disabled]="view().cameraBusy ? 'true' : null">
          {{ view().labels.openCamera }}
        </button>
        <button type="button" class="camera-capture-button" data-action="snap" [hidden]="!view().cameraActive" [disabled]="view().locked">
          {{ view().labels.takePhoto }}
        </button>
        <button type="button" class="camera-capture-button" data-action="switch" [hidden]="!view().cameraActive" [disabled]="view().locked">
          {{ view().labels.switchCamera }}
        </button>
        <button type="button" class="camera-capture-button" data-action="close" [hidden]="!view().cameraActive && !view().cameraBusy" [disabled]="view().locked">
          {{ view().labels.closeCamera }}
        </button>
        <button type="button" class="camera-capture-button" data-action="retake" [hidden]="view().cameraActive || !view().hasPhoto" [disabled]="view().locked" [attr.aria-disabled]="view().cameraBusy ? 'true' : null">
          {{ view().labels.retake }}
        </button>
        <button type="button" class="camera-capture-button" data-action="upload" [disabled]="view().locked">
          {{ view().labels.uploadPhoto }}
        </button>
        <button type="button" class="camera-capture-button" data-action="remove" [hidden]="!view().hasPhoto" [disabled]="view().locked">
          {{ view().labels.removePhoto }}
        </button>
      </div>
      <input
        [id]="id + '-file'"
        type="file"
        class="camera-capture-file"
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
      <p [id]="id + '-device-error'" class="camera-capture-device-error" role="alert" [hidden]="!view().deviceError">{{ view().deviceError }}</p>
      @if (description()) {
        <p [id]="id + '-description'" class="camera-capture-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="camera-capture-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="camera-capture-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmCameraCapture {
  readonly value = input<File | null | undefined>(undefined)
  readonly defaultValue = input<File | null | undefined>(undefined)
  readonly src = input<string | undefined>(undefined)
  readonly facingMode = input<CameraFacingMode | undefined>(undefined)
  readonly maxSize = input<number | undefined>(undefined)
  readonly maxDimension = input<number | undefined>(undefined)
  readonly accept = input<string | undefined>(undefined)
  readonly mediaProvider = input<MediaDeviceProvider | undefined>(undefined)
  readonly captureFrame = input<CameraCaptureOptions['captureFrame']>(undefined)
  readonly labels = input<Partial<CameraCaptureLabels> | undefined>(undefined)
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
  readonly variant = input<CameraCaptureVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<File | null>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-camera-capture-${++nextCameraCaptureId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: CameraCaptureState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: CameraCaptureOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      src: this.src(),
      facingMode: this.facingMode(),
      maxSize: this.maxSize(),
      maxDimension: this.maxDimension(),
      accept: this.accept(),
      mediaProvider: this.mediaProvider(),
      captureFrame: this.captureFrame(),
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
    this.state ??= new CameraCaptureState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncCameraCapture(this.rootEl().nativeElement, this.view(), this.state?.stream ?? null))
    afterNextRender(() => {
      destroyRef.onDestroy(connectCameraCapture(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
