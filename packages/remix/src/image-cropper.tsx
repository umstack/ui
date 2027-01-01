import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, ImageCropValue, ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation, MediaExportOptions, MediaExportResult } from '@umstack/core'

export interface ImageCropperProps
  extends AccessibilityProps, Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: ImageCropValue | null) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: ImageCropperProps, contextI18n: I18nContextValue): ImageCropperOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ImageCropper(handle: Handle<ImageCropperProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-image-cropper`
  const state = new ImageCropperState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectImageCropper(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      render: () => { void handle.update() },
    })
    signal.addEventListener('abort', () => {
      disconnect()
      root = undefined
    }, { once: true })
  })

  return () => {
    const props = handle.props
    const { variant = 'flat', radius } = props
    state.sync(fieldOptions(props, contextI18n()))
    const view = state.view
    handle.queueTask(() => { if (root) syncImageCropper(root, view) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('image-cropper', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        data-variant={variant}
        data-radius={radius}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
      >
        {props.label && (
          <label id={`${id}-label`} for={`${id}-file`} class="image-cropper-label">{props.label}</label>
        )}
        <div class="image-cropper-stage" role="group" aria-label={view.labels.stageLabel}>
          <div class="image-cropper-canvas" dir="ltr" hidden={!view.hasImage}>
            <img class="image-cropper-image" crossOrigin={view.crossOrigin} src={view.src || undefined} alt="" draggable={false} />
            <div
              class="image-cropper-frame"
              role="application"
              tabIndex={view.canEdit ? 0 : -1}
              aria-label={view.labels.cropFrameLabel}
              hidden={!view.ready}
            >
              <span class="image-cropper-handle" aria-hidden="true" />
            </div>
          </div>
          <p class="image-cropper-empty" hidden={view.hasImage}>{view.labels.empty}</p>
        </div>
        <div class="image-cropper-controls">
          <button type="button" class="image-cropper-button" data-action="choose" disabled={view.locked}>
            {view.hasImage ? view.labels.replaceImage : view.labels.chooseImage}
          </button>
          <button type="button" class="image-cropper-button" data-action="rotate-left" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
            {view.labels.rotateLeft}
          </button>
          <button type="button" class="image-cropper-button" data-action="rotate-right" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
            {view.labels.rotateRight}
          </button>
          <button type="button" class="image-cropper-button" data-action="flip" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'} aria-pressed={view.flipX ? 'true' : 'false'}>
            {view.labels.flipHorizontal}
          </button>
          <button type="button" class="image-cropper-button" data-action="reset" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
            {view.labels.resetCrop}
          </button>
          <button type="button" class="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canRemove ? undefined : 'true'}>
            {view.labels.removeImage}
          </button>
          <label class="image-cropper-size-field" for={`${id}-width`}>
            <span>{view.fixedShape ? view.labels.size : view.labels.width}</span>
            <input
              id={`${id}-width`}
              type="range"
              class="image-cropper-size"
              data-side="width"
              min={5}
              max={view.maxWidthPercent}
              value={String(view.widthPercent)}
              aria-valuetext={`${view.widthPercent}%`}
              disabled={!view.canEdit}
            />
          </label>
          <label class="image-cropper-size-field" for={`${id}-height`} hidden={view.fixedShape}>
            <span>{view.labels.height}</span>
            <input
              id={`${id}-height`}
              type="range"
              class="image-cropper-size"
              data-side="height"
              min={5}
              max={100}
              value={String(view.heightPercent)}
              aria-valuetext={`${view.heightPercent}%`}
              disabled={!view.canEdit}
            />
          </label>
          <span class="image-cropper-result" hidden={!view.resultText}>{view.resultText}</span>
        </div>
        <input
          id={`${id}-file`}
          type="file"
          class="image-cropper-file"
          data-name={props.name}
          accept={view.accept}
          aria-label={view.groupLabel}
          aria-labelledby={view.groupLabelledby}
          disabled={props.disabled}
          required={view.behavior === 'native' && view.inputRequired}
          aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        {props.description && <p id={`${id}-description`} class="image-cropper-description">{props.description}</p>}
        <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="image-cropper-status" role="status">{view.status}</p>
      </div>
    )
  }
}
