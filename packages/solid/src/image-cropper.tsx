import { createEffect, createMemo, createSignal, createUniqueId, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { I18nContextValue, ImageCropValue, ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation, MediaExportOptions, MediaExportResult } from '@umstack/core'

type FieldOptions = Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageCropperProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: ImageCropValue | null) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: ImageCropperProps, i18n: I18nContextValue): ImageCropperOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  src: props.src,
  aspectRatio: props.aspectRatio,
  maxDimension: props.maxDimension,
  outputType: props.outputType,
  maxSize: props.maxSize,
  accept: props.accept,
  labels: props.labels,
  i18n,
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
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'src', 'aspectRatio', 'maxDimension', 'outputType', 'maxSize', 'accept', 'labels', 'i18n',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-image-cropper`
  const state = untrack(() => new ImageCropperState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncImageCropper(root, current) })
  onSettled(() => {
    let connected = false
    const disconnect = connectImageCropper(root!, state, {
      onValueChange: value => props.onValueChange?.(value),
      render: () => {
        setVersion(v => v + 1)
        // Solid is still flushing while the field connects, and continues with this write by itself.
        if (connected) flush()
      },
    })
    connected = true
    return disconnect
  })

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
      <div class="image-cropper-stage" role="group" aria-label={view().labels.stageLabel}>
        <div class="image-cropper-canvas" dir="ltr" hidden={!view().hasImage}>
          <img class="image-cropper-image" crossorigin={view().crossOrigin} src={view().src || undefined} alt="" draggable="false" />
          <div
            class="image-cropper-frame"
            role="application"
            tabindex={view().canEdit ? 0 : -1}
            aria-label={view().labels.cropFrameLabel}
            hidden={!view().ready}
          >
            <span class="image-cropper-handle" aria-hidden="true" />
          </div>
        </div>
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
        <button type="button" class="image-cropper-button" data-action="remove" disabled={view().locked} aria-disabled={view().canRemove ? undefined : 'true'}>
          {view().labels.removeImage}
        </button>
        <label class="image-cropper-size-field" for={`${id}-width`}>
          <span>{view().fixedShape ? view().labels.size : view().labels.width}</span>
          <input
            id={`${id}-width`}
            type="range"
            class="image-cropper-size"
            data-side="width"
            min={5}
            max={view().maxWidthPercent}
            value={view().widthPercent}
            aria-valuetext={`${view().widthPercent}%`}
            disabled={!view().canEdit}
          />
        </label>
        <label class="image-cropper-size-field" for={`${id}-height`} hidden={view().fixedShape}>
          <span>{view().labels.height}</span>
          <input
            id={`${id}-height`}
            type="range"
            class="image-cropper-size"
            data-side="height"
            min={5}
            max={100}
            value={view().heightPercent}
            aria-valuetext={`${view().heightPercent}%`}
            disabled={!view().canEdit}
          />
        </label>
        <span class="image-cropper-result" hidden={!view().resultText}>{view().resultText}</span>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        class="image-cropper-file"
        data-name={props.name}
        accept={view().accept}
        aria-label={view().groupLabel}
        aria-labelledby={view().groupLabelledby}
        disabled={props.disabled}
        required={view().behavior === 'native' && view().inputRequired}
        aria-required={view().behavior === 'aria' && view().inputRequired ? 'true' : undefined}
        aria-describedby={view().describedBy}
        aria-invalid={view().error ? 'true' : undefined}
      />
      <Show when={props.description}>
        <p id={`${id}-description`} class="image-cropper-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="image-cropper-status" role="status">{view().status}</p>
    </div>
  )
}
