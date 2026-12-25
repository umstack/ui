import { createEffect, createMemo, createSignal, createUniqueId, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToBlob, formatImageCropValue, parseImageCropValue } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation } from '@umstack/core'

type FieldOptions = Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageCropperProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: ImageCropperProps): ImageCropperOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  src: props.src,
  aspectRatio: props.aspectRatio,
  minZoom: props.minZoom,
  maxZoom: props.maxZoom,
  accept: props.accept,
  labels: props.labels,
  required: props.required,
  disabled: props.disabled,
  readOnly: props.readOnly,
  label: props.label,
  description: props.description,
  errorMessage: props.errorMessage,
  validationBehavior: props.validationBehavior,
  ariaLabel: text(props['aria-label']),
  ariaLabelledby: text(props['aria-labelledby']),
  ariaDescribedby: text(props['aria-describedby']),
})

export function ImageCropper(props: ImageCropperProps) {
  const rest = omit(
    props,
    'value', 'defaultValue', 'src', 'aspectRatio', 'minZoom', 'maxZoom', 'accept', 'labels',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-image-cropper`
  const state = untrack(() => new ImageCropperState(id, fieldOptions(props)))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props))
    return state.view
  })

  createEffect(view, current => { if (root) syncImageCropper(root, current) })
  onSettled(() => connectImageCropper(root!, state, {
    onValueChange: value => props.onValueChange?.(value),
    render: () => {
      setVersion(v => v + 1)
      flush()
    },
  }))

  return (
    <div
      {...rest}
      ref={node => {
        root = node
        untrack(() => { if (typeof props.ref === 'function') props.ref(node) })
      }}
      class={['image-cropper', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-radius={props.radius}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-file`} class="image-cropper-label">{props.label}</label>
      </Show>
      <div class="image-cropper-stage" aria-label={view().labels.stageLabel}>
        <img
          class="image-cropper-image"
          src={view().hasImage ? view().src : undefined}
          alt=""
          draggable={false}
          hidden={!view().hasImage}
        />
        <div
          class="image-cropper-frame"
          role="application"
          tabindex={view().canEdit ? 0 : -1}
          aria-label={view().labels.cropFrameLabel}
          hidden={!view().hasImage}
        />
        <p class="image-cropper-empty" hidden={view().hasImage}>{view().labels.empty}</p>
      </div>
      <div class="image-cropper-controls">
        <button type="button" class="image-cropper-button" data-action="choose" disabled={view().locked}>
          {view().hasImage ? view().labels.replaceImage : view().labels.chooseImage}
        </button>
        <button type="button" class="image-cropper-button" data-action="rotate-left" disabled={view().locked} aria-disabled={view().canEdit ? undefined : 'true'}>
          {view().labels.rotateLeft}
        </button>
        <button type="button" class="image-cropper-button" data-action="rotate-right" disabled={view().locked} aria-disabled={view().canEdit ? undefined : 'true'}>
          {view().labels.rotateRight}
        </button>
        <button type="button" class="image-cropper-button" data-action="flip" disabled={view().locked} aria-disabled={view().canEdit ? undefined : 'true'} aria-pressed={view().flipX ? 'true' : 'false'}>
          {view().labels.flipHorizontal}
        </button>
        <button type="button" class="image-cropper-button" data-action="reset" disabled={view().locked} aria-disabled={view().canEdit ? undefined : 'true'}>
          {view().labels.resetCrop}
        </button>
        <button type="button" class="image-cropper-button" data-action="remove" disabled={view().locked} aria-disabled={view().canEdit ? undefined : 'true'}>
          {view().labels.removeImage}
        </button>
        <label class="image-cropper-zoom-field" for={`${id}-zoom`}>
          <span class="image-cropper-zoom-label">{view().labels.zoom} {view().zoomPercent}%</span>
          <input
            id={`${id}-zoom`}
            type="range"
            class="image-cropper-zoom"
            min={view().minZoom}
            max={view().maxZoom}
            step="0.05"
            value={view().zoom}
            disabled={!view().canEdit}
            aria-label={view().labels.zoom}
          />
        </label>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        class="image-cropper-file"
        accept={view().accept}
        disabled={props.disabled}
        required={view().behavior === 'native' && view().inputRequired}
        aria-required={view().behavior === 'aria' && view().inputRequired ? 'true' : undefined}
        aria-describedby={view().describedBy}
        aria-invalid={view().error ? 'true' : undefined}
      />
      <input type="hidden" class="image-cropper-value" name={props.name} value={view().value} disabled={props.disabled} />
      <Show when={props.description}>
        <p id={`${id}-description`} class="image-cropper-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="image-cropper-status" role="status">{view().status}</p>
    </div>
  )
}
