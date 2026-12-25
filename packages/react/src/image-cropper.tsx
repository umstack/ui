import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { AccessibilityProps, ImageCropperOptions, ImageCropperVariant, Radius } from '@umstack/core'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToBlob, formatImageCropValue, parseImageCropValue } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation } from '@umstack/core'

export interface ImageCropperProps
  extends AccessibilityProps, Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function ImageCropper({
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
}: ImageCropperProps) {
  const id = `um-ic-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const options: ImageCropperOptions = { ...field, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new ImageCropperState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncImageCropper(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectImageCropper(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('image-cropper', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-radius={radius}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-file`} className="image-cropper-label">{field.label}</label>
      )}
      <div className="image-cropper-stage" aria-label={view.labels.stageLabel}>
        <img
          className="image-cropper-image"
          src={view.hasImage ? view.src : undefined}
          alt=""
          draggable={false}
          hidden={!view.hasImage}
          style={{ transform: view.imageTransform }}
        />
        <div
          className="image-cropper-frame"
          role="application"
          tabIndex={view.canEdit ? 0 : -1}
          aria-label={view.labels.cropFrameLabel}
          hidden={!view.hasImage}
          style={view.frameStyle}
        />
        <p className="image-cropper-empty" hidden={view.hasImage}>{view.labels.empty}</p>
      </div>
      <div className="image-cropper-controls">
        <button type="button" className="image-cropper-button" data-action="choose" disabled={view.locked}>
          {view.hasImage ? view.labels.replaceImage : view.labels.chooseImage}
        </button>
        <button type="button" className="image-cropper-button" data-action="rotate-left" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
          {view.labels.rotateLeft}
        </button>
        <button type="button" className="image-cropper-button" data-action="rotate-right" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
          {view.labels.rotateRight}
        </button>
        <button type="button" className="image-cropper-button" data-action="flip" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'} aria-pressed={view.flipX ? 'true' : 'false'}>
          {view.labels.flipHorizontal}
        </button>
        <button type="button" className="image-cropper-button" data-action="reset" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
          {view.labels.resetCrop}
        </button>
        <button type="button" className="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
          {view.labels.removeImage}
        </button>
        <label className="image-cropper-zoom-field" htmlFor={`${id}-zoom`}>
          <span className="image-cropper-zoom-label">{view.labels.zoom} {view.zoomPercent}%</span>
          <input
            id={`${id}-zoom`}
            type="range"
            className="image-cropper-zoom"
            min={view.minZoom}
            max={view.maxZoom}
            step="0.05"
            defaultValue={view.zoom}
            disabled={!view.canEdit}
            aria-label={view.labels.zoom}
          />
        </label>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        className="image-cropper-file"
        accept={view.accept}
        disabled={field.disabled}
        required={view.behavior === 'native' && view.inputRequired}
        aria-required={(view.behavior === 'aria' && view.inputRequired) || undefined}
        aria-describedby={view.describedBy}
        aria-invalid={view.error ? 'true' : undefined}
      />
      <input type="hidden" className="image-cropper-value" name={name} value={view.value} disabled={field.disabled} readOnly />
      {field.description && <p id={`${id}-description`} className="image-cropper-description">{field.description}</p>}
      <p id={`${id}-error`} className="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="image-cropper-status" role="status">{view.status}</p>
    </div>
  )
}
