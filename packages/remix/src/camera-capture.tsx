import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { CameraCaptureState, cls, connectCameraCapture, syncCameraCapture } from '@umstack/core'
import type { AccessibilityProps, CameraCaptureOptions, CameraCaptureVariant, I18nContextValue, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/camera-capture'

export { redrawPicture } from '@umstack/core'
export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode } from '@umstack/core'

export interface CameraCaptureProps
  extends AccessibilityProps, Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: CameraCaptureVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: File | null) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: CameraCaptureProps, contextI18n: I18nContextValue): CameraCaptureOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function CameraCapture(handle: Handle<CameraCaptureProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-camera-capture`
  const state = new CameraCaptureState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectCameraCapture(node, state, {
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
    handle.queueTask(() => { if (root) syncCameraCapture(root, view, state.stream) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('camera-capture', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        data-variant={variant}
        data-radius={radius}
        data-phase={view.phase}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
      >
        {props.label && (
          <label id={`${id}-label`} for={`${id}-file`} class="camera-capture-label">{props.label}</label>
        )}
        <div class="camera-capture-stage">
          <video
            class="camera-capture-video"
            playsInline
            muted
            autoPlay
            aria-label={view.labels.livePreviewLabel}
            hidden={!view.cameraActive}
          />
          <img
            class="camera-capture-preview"
            src={view.src || undefined}
            alt={view.labels.previewAlt}
            hidden={!view.showPreview}
          />
          <p class="camera-capture-empty" hidden={view.cameraActive || view.showPreview}>{view.emptyText}</p>
        </div>
        <div class="camera-capture-actions">
          <button type="button" class="camera-capture-button" data-action="open" hidden={view.cameraActive || view.hasPhoto} disabled={view.locked} aria-disabled={view.cameraBusy ? 'true' : undefined}>
            {view.labels.openCamera}
          </button>
          <button type="button" class="camera-capture-button" data-action="snap" hidden={!view.cameraActive} disabled={view.locked}>
            {view.labels.takePhoto}
          </button>
          <button type="button" class="camera-capture-button" data-action="switch" hidden={!view.cameraActive} disabled={view.locked}>
            {view.labels.switchCamera}
          </button>
          <button type="button" class="camera-capture-button" data-action="close" hidden={!view.cameraActive && !view.cameraBusy} disabled={view.locked}>
            {view.labels.closeCamera}
          </button>
          <button type="button" class="camera-capture-button" data-action="retake" hidden={view.cameraActive || !view.hasPhoto} disabled={view.locked} aria-disabled={view.cameraBusy ? 'true' : undefined}>
            {view.labels.retake}
          </button>
          <button type="button" class="camera-capture-button" data-action="upload" disabled={view.locked}>
            {view.labels.uploadPhoto}
          </button>
          <button type="button" class="camera-capture-button" data-action="remove" hidden={!view.hasPhoto} disabled={view.locked}>
            {view.labels.removePhoto}
          </button>
        </div>
        <input
          id={`${id}-file`}
          type="file"
          class="camera-capture-file"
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
        <p id={`${id}-device-error`} class="camera-capture-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
        {props.description && <p id={`${id}-description`} class="camera-capture-description">{props.description}</p>}
        <p id={`${id}-error`} class="camera-capture-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="camera-capture-status" role="status">{view.status}</p>
      </div>
    )
  }
}
