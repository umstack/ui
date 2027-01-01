import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
import type { AccessibilityProps, ImageCropperOptions, ImageCropperVariant, ImageCropValue, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-cropper'

export { clampCrop, cropImageToFile, cropPixels, normalizeImageCrop } from '@umstack/core'
export type { ImageCropperLabels, ImageCropperVariant, ImageCropValue, ImageRotation, MediaExportOptions, MediaExportResult } from '@umstack/core'

export interface ImageCropperProps
  extends AccessibilityProps, Omit<ImageCropperOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: ImageCropperVariant
  radius?: Radius
  name?: string
  /** `null` after the picture was removed. */
  onValueChange?: (value: ImageCropValue | null) => void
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
  'use no memo'
  const id = `um-ic-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: ImageCropperOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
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
      <div className="image-cropper-stage" role="group" aria-label={view.labels.stageLabel}>
        <div className="image-cropper-canvas" dir="ltr" hidden={!view.hasImage}>
          <img
            className="image-cropper-image"
            crossOrigin={view.crossOrigin}
            src={view.src || undefined}
            alt=""
            draggable={false}
          />
          <div
            className="image-cropper-frame"
            role="application"
            tabIndex={view.canEdit ? 0 : -1}
            aria-label={view.labels.cropFrameLabel}
            hidden={!view.ready}
          >
            <span className="image-cropper-handle" aria-hidden="true" />
          </div>
        </div>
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
        <button type="button" className="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canRemove ? undefined : 'true'}>
          {view.labels.removeImage}
        </button>
        <label className="image-cropper-size-field" htmlFor={`${id}-width`}>
          <span>{view.fixedShape ? view.labels.size : view.labels.width}</span>
          <input
            id={`${id}-width`}
            type="range"
            className="image-cropper-size"
            data-side="width"
            min={5}
            max={view.maxWidthPercent}
            defaultValue={view.widthPercent}
            aria-valuetext={`${view.widthPercent}%`}
            disabled={!view.canEdit}
          />
        </label>
        <label className="image-cropper-size-field" htmlFor={`${id}-height`} hidden={view.fixedShape}>
          <span>{view.labels.height}</span>
          <input
            id={`${id}-height`}
            type="range"
            className="image-cropper-size"
            data-side="height"
            min={5}
            max={100}
            defaultValue={view.heightPercent}
            aria-valuetext={`${view.heightPercent}%`}
            disabled={!view.canEdit}
          />
        </label>
        <span className="image-cropper-result" hidden={!view.resultText}>{view.resultText}</span>
      </div>
      <input
        id={`${id}-file`}
        type="file"
        className="image-cropper-file"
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
      {field.description && <p id={`${id}-description`} className="image-cropper-description">{field.description}</p>}
      <p id={`${id}-error`} className="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="image-cropper-status" role="status">{view.status}</p>
    </div>
  )
}
