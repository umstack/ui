import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { AccessibilityProps, ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToBlob, formatImageCropValue, parseImageCropValue } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation } from '@umstack/core'

export interface ImageCropperProps
  extends AccessibilityProps, Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: ImageCropperProps): ImageCropperOptions => ({
  ...props,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ImageCropper(handle: Handle<ImageCropperProps>) {
  const id = `${handle.id}-image-cropper`
  const state = new ImageCropperState(id, fieldOptions(handle.props))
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
    state.sync(fieldOptions(props))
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
        <div class="image-cropper-stage" aria-label={view.labels.stageLabel}>
          <img
            class="image-cropper-image"
            src={view.hasImage ? view.src : undefined}
            alt=""
            draggable={false}
            hidden={!view.hasImage}
          />
          <div
            class="image-cropper-frame"
            role="application"
            tabIndex={view.canEdit ? 0 : -1}
            aria-label={view.labels.cropFrameLabel}
            hidden={!view.hasImage}
          />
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
          <button type="button" class="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
            {view.labels.removeImage}
          </button>
          <label class="image-cropper-zoom-field" for={`${id}-zoom`}>
            <span class="image-cropper-zoom-label">{view.labels.zoom} {view.zoomPercent}%</span>
            <input
              id={`${id}-zoom`}
              type="range"
              class="image-cropper-zoom"
              min={view.minZoom}
              max={view.maxZoom}
              step="0.05"
              value={String(view.zoom)}
              disabled={!view.canEdit}
              aria-label={view.labels.zoom}
            />
          </label>
        </div>
        <input
          id={`${id}-file`}
          type="file"
          class="image-cropper-file"
          accept={view.accept}
          disabled={props.disabled}
          required={view.behavior === 'native' && view.inputRequired}
          aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        <input type="hidden" class="image-cropper-value" name={props.name} value={view.value} disabled={props.disabled} />
        {props.description && <p id={`${id}-description`} class="image-cropper-description">{props.description}</p>}
        <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="image-cropper-status" role="status">{view.status}</p>
      </div>
    )
  }
}
