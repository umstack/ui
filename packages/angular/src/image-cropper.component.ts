import '@umstack/core/css/image-cropper'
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
import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type {
  ImageCropperLabels,
  ImageCropperOptions,
  ImageCropperVariant,
  ImageCropValue,
  ImageRotation,
  Radius,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { MediaExportOptions, MediaExportResult } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation }

let nextImageCropperId = 0

@Component({
  selector: 'um-image-cropper',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('image-cropper', class())"
      role="group"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-file'" class="image-cropper-label">{{ label() }}</label>
      }
      <div class="image-cropper-stage" role="group" [attr.aria-label]="view().labels.stageLabel">
        <div class="image-cropper-canvas" dir="ltr" [hidden]="!view().hasImage">
          <img class="image-cropper-image" [attr.crossorigin]="view().crossOrigin ?? null" [attr.src]="view().src || null" alt="" draggable="false" />
          <div
            class="image-cropper-frame"
            role="application"
            [attr.tabindex]="view().canEdit ? 0 : -1"
            [attr.aria-label]="view().labels.cropFrameLabel"
            [hidden]="!view().ready"
          >
            <span class="image-cropper-handle" aria-hidden="true"></span>
          </div>
        </div>
        <p class="image-cropper-empty" [hidden]="view().hasImage">{{ view().labels.empty }}</p>
      </div>
      <div class="image-cropper-controls">
        <button type="button" class="image-cropper-button" data-action="choose" [disabled]="view().locked">
          {{ view().hasImage ? view().labels.replaceImage : view().labels.chooseImage }}
        </button>
        <button type="button" class="image-cropper-button" data-action="rotate-left" [disabled]="view().locked" [attr.aria-disabled]="view().canEdit ? null : 'true'">
          {{ view().labels.rotateLeft }}
        </button>
        <button type="button" class="image-cropper-button" data-action="rotate-right" [disabled]="view().locked" [attr.aria-disabled]="view().canEdit ? null : 'true'">
          {{ view().labels.rotateRight }}
        </button>
        <button type="button" class="image-cropper-button" data-action="flip" [disabled]="view().locked" [attr.aria-disabled]="view().canEdit ? null : 'true'" [attr.aria-pressed]="view().flipX ? 'true' : 'false'">
          {{ view().labels.flipHorizontal }}
        </button>
        <button type="button" class="image-cropper-button" data-action="reset" [disabled]="view().locked" [attr.aria-disabled]="view().canEdit ? null : 'true'">
          {{ view().labels.resetCrop }}
        </button>
        <button type="button" class="image-cropper-button" data-action="remove" [disabled]="view().locked" [attr.aria-disabled]="view().canRemove ? null : 'true'">
          {{ view().labels.removeImage }}
        </button>
        <label class="image-cropper-size-field" [for]="id + '-width'">
          <span>{{ view().fixedShape ? view().labels.size : view().labels.width }}</span>
          <input
            [id]="id + '-width'"
            type="range"
            class="image-cropper-size"
            data-side="width"
            min="5"
            [attr.max]="view().maxWidthPercent"
            [value]="view().widthPercent"
            [attr.aria-valuetext]="view().widthPercent + '%'"
            [disabled]="!view().canEdit"
          />
        </label>
        <label class="image-cropper-size-field" [for]="id + '-height'" [hidden]="view().fixedShape">
          <span>{{ view().labels.height }}</span>
          <input
            [id]="id + '-height'"
            type="range"
            class="image-cropper-size"
            data-side="height"
            min="5"
            max="100"
            [value]="view().heightPercent"
            [attr.aria-valuetext]="view().heightPercent + '%'"
            [disabled]="!view().canEdit"
          />
        </label>
        <span class="image-cropper-result" [hidden]="!view().resultText">{{ view().resultText }}</span>
      </div>
      <input
        [id]="id + '-file'"
        type="file"
        class="image-cropper-file"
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
      @if (description()) {
        <p [id]="id + '-description'" class="image-cropper-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="image-cropper-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="image-cropper-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmImageCropper {
  readonly value = input<ImageCropValue | null | undefined>(undefined)
  readonly defaultValue = input<ImageCropValue | null | undefined>(undefined)
  readonly src = input<string | undefined>(undefined)
  readonly aspectRatio = input<number | undefined>(undefined)
  readonly maxDimension = input<number | undefined>(undefined)
  readonly outputType = input<ImageCropperOptions['outputType']>(undefined)
  readonly maxSize = input<number | undefined>(undefined)
  readonly accept = input<string | undefined>(undefined)
  readonly labels = input<Partial<ImageCropperLabels> | undefined>(undefined)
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
  readonly variant = input<ImageCropperVariant | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<ImageCropValue | null>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-image-cropper-${++nextImageCropperId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: ImageCropperState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: ImageCropperOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      src: this.src(),
      aspectRatio: this.aspectRatio(),
      maxDimension: this.maxDimension(),
      outputType: this.outputType(),
      maxSize: this.maxSize(),
      accept: this.accept(),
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
    this.state ??= new ImageCropperState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncImageCropper(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectImageCropper(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
