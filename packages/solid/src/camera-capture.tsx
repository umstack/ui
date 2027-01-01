import { createEffect, createMemo, createSignal, createUniqueId, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { CameraCaptureState, connectCameraCapture, syncCameraCapture } from '@umstack/core'
import type { CameraCaptureOptions, CameraCaptureVariant, I18nContextValue, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/camera-capture'

export { redrawPicture } from '@umstack/core'
export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode } from '@umstack/core'

type FieldOptions = Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface CameraCaptureProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: CameraCaptureVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: File | null) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: CameraCaptureProps, i18n: I18nContextValue): CameraCaptureOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  src: props.src,
  facingMode: props.facingMode,
  maxSize: props.maxSize,
  maxDimension: props.maxDimension,
  accept: props.accept,
  mediaProvider: props.mediaProvider,
  captureFrame: props.captureFrame,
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

export function CameraCapture(props: CameraCaptureProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'src', 'facingMode', 'accept', 'maxSize', 'maxDimension', 'mediaProvider', 'captureFrame', 'labels', 'i18n',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-camera-capture`
  const state = untrack(() => new CameraCaptureState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncCameraCapture(root, current, state.stream) })
  onSettled(() => {
    let connected = false
    const disconnect = connectCameraCapture(root!, state, {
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
      class={['camera-capture', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-radius={props.radius}
      data-phase={view().phase}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-file`} class="camera-capture-label">{props.label}</label>
      </Show>
      <div class="camera-capture-stage">
        <video class="camera-capture-video" playsinline muted autoplay aria-label={view().labels.livePreviewLabel} hidden={!view().cameraActive} />
        <img class="camera-capture-preview" src={view().src || undefined} alt={view().labels.previewAlt} hidden={!view().showPreview} />
        <p class="camera-capture-empty" hidden={view().cameraActive || view().showPreview}>{view().emptyText}</p>
      </div>
      <div class="camera-capture-actions">
        <button type="button" class="camera-capture-button" data-action="open" hidden={view().cameraActive || view().hasPhoto} disabled={view().locked} aria-disabled={view().cameraBusy ? 'true' : undefined}>
          {view().labels.openCamera}
        </button>
        <button type="button" class="camera-capture-button" data-action="snap" hidden={!view().cameraActive} disabled={view().locked}>
          {view().labels.takePhoto}
        </button>
        <button type="button" class="camera-capture-button" data-action="switch" hidden={!view().cameraActive} disabled={view().locked}>
          {view().labels.switchCamera}
        </button>
        <button type="button" class="camera-capture-button" data-action="close" hidden={!view().cameraActive && !view().cameraBusy} disabled={view().locked}>
          {view().labels.closeCamera}
        </button>
        <button type="button" class="camera-capture-button" data-action="retake" hidden={view().cameraActive || !view().hasPhoto} disabled={view().locked} aria-disabled={view().cameraBusy ? 'true' : undefined}>
          {view().labels.retake}
        </button>
        <button type="button" class="camera-capture-button" data-action="upload" disabled={view().locked}>
          {view().labels.uploadPhoto}
        </button>
        <button type="button" class="camera-capture-button" data-action="remove" hidden={!view().hasPhoto} disabled={view().locked}>
          {view().labels.removePhoto}
        </button>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        class="camera-capture-file"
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
      <p id={`${id}-device-error`} class="camera-capture-device-error" role="alert" hidden={!view().deviceError}>{view().deviceError}</p>
      <Show when={props.description}>
        <p id={`${id}-description`} class="camera-capture-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="camera-capture-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="camera-capture-status" role="status">{view().status}</p>
    </div>
  )
}
