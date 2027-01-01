import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { CameraCaptureState, cls, connectCameraCapture, syncCameraCapture } from '@umstack/core'
import type { AccessibilityProps, CameraCaptureOptions, CameraCaptureVariant, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/camera-capture'

export { redrawPicture } from '@umstack/core'
export type { CameraCaptureLabels, CameraCapturePhase, CameraCaptureVariant, CameraFacingMode } from '@umstack/core'

export interface CameraCaptureProps
  extends AccessibilityProps, Omit<CameraCaptureOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: CameraCaptureVariant
  radius?: Radius
  name?: string
  /** `null` after the photo was removed. */
  onValueChange?: (value: File | null) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function CameraCapture({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  radius,
  name,
  onValueChange,
  className,
  ref,
  ...field
}: CameraCaptureProps) {
  'use no memo'
  const id = `um-cc-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: CameraCaptureOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new CameraCaptureState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncCameraCapture(rootRef.current, view, state.stream)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectCameraCapture(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('camera-capture', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-radius={radius}
      data-phase={view.phase}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-file`} className="camera-capture-label">{field.label}</label>
      )}
      <div className="camera-capture-stage">
        <video
          className="camera-capture-video"
          playsInline
          muted
          autoPlay
          aria-label={view.labels.livePreviewLabel}
          hidden={!view.cameraActive}
        />
        <img
          className="camera-capture-preview"
          src={view.src || undefined}
          alt={view.labels.previewAlt}
          hidden={!view.showPreview}
        />
        <p className="camera-capture-empty" hidden={view.cameraActive || view.showPreview}>{view.emptyText}</p>
      </div>
      <div className="camera-capture-actions">
        <button type="button" className="camera-capture-button" data-action="open" hidden={view.cameraActive || view.hasPhoto} disabled={view.locked} aria-disabled={view.cameraBusy || undefined}>
          {view.labels.openCamera}
        </button>
        <button type="button" className="camera-capture-button" data-action="snap" hidden={!view.cameraActive} disabled={view.locked}>
          {view.labels.takePhoto}
        </button>
        <button type="button" className="camera-capture-button" data-action="switch" hidden={!view.cameraActive} disabled={view.locked}>
          {view.labels.switchCamera}
        </button>
        <button type="button" className="camera-capture-button" data-action="close" hidden={!view.cameraActive && !view.cameraBusy} disabled={view.locked}>
          {view.labels.closeCamera}
        </button>
        <button type="button" className="camera-capture-button" data-action="retake" hidden={view.cameraActive || !view.hasPhoto} disabled={view.locked} aria-disabled={view.cameraBusy || undefined}>
          {view.labels.retake}
        </button>
        <button type="button" className="camera-capture-button" data-action="upload" disabled={view.locked}>
          {view.labels.uploadPhoto}
        </button>
        <button type="button" className="camera-capture-button" data-action="remove" hidden={!view.hasPhoto} disabled={view.locked}>
          {view.labels.removePhoto}
        </button>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        className="camera-capture-file"
        data-name={name}
        accept={view.accept}
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        disabled={field.disabled}
        required={view.behavior === 'native' && view.inputRequired}
        aria-required={(view.behavior === 'aria' && view.inputRequired) || undefined}
        aria-describedby={view.describedBy}
        aria-invalid={view.error ? 'true' : undefined}
      />
      <p id={`${id}-device-error`} className="camera-capture-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
      {field.description && <p id={`${id}-description`} className="camera-capture-description">{field.description}</p>}
      <p id={`${id}-error`} className="camera-capture-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="camera-capture-status" role="status">{view.status}</p>
    </div>
  )
}
