import { useEffect, useId, useRef, useState, type Ref } from 'react'
import {
  arrowHeadPoints,
  cls,
  connectImageAnnotator,
  ImageAnnotatorState,
  syncImageAnnotator,
} from '@umstack/core'
import type { AccessibilityProps, ImageAnnotationDocument, ImageAnnotatorOptions, ImageAnnotatorVariant, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/image-annotator'

export { annotationsToFile, normalizeImageAnnotations } from '@umstack/core'
export type {
  AnnotationColorSwatch,
  AnnotationTool,
  ImageAnnotationDocument,
  ImageAnnotationItem,
  ImageAnnotatorLabels,
  ImageAnnotatorVariant,
  MediaExportOptions,
  MediaExportResult,
} from '@umstack/core'

export interface ImageAnnotatorProps
  extends AccessibilityProps, Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: ImageAnnotatorVariant
  radius?: Radius
  name?: string
  /** `null` when a stored picture has no marks. */
  onValueChange?: (value: ImageAnnotationDocument | null) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function ImageAnnotator({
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
}: ImageAnnotatorProps) {
  'use no memo'
  const id = `um-ia-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: ImageAnnotatorOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new ImageAnnotatorState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onValueChange)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    callbackRef.current = onValueChange
    if (rootRef.current) syncImageAnnotator(rootRef.current, view)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectImageAnnotator(rootRef.current, state, {
      onValueChange: value => callbackRef.current?.(value),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('image-annotator', className)}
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
        <label id={`${id}-label`} htmlFor={`${id}-file`} className="image-annotator-label">{field.label}</label>
      )}
      <div className="image-annotator-toolbar">
        <div className="image-annotator-tools">
          <button type="button" className="image-annotator-button" data-action="choose" disabled={view.locked}>
            {view.labels.chooseImage}
          </button>
          {(['pen', 'arrow', 'rect', 'text'] as const).map(tool => (
            <button
              key={tool}
              type="button"
              className="image-annotator-button"
              data-action="tool"
              data-tool={tool}
              disabled={view.locked}
              aria-pressed={view.tool === tool ? 'true' : 'false'}
            >
              {tool === 'pen' ? view.labels.toolPen : tool === 'arrow' ? view.labels.toolArrow : tool === 'rect' ? view.labels.toolRect : view.labels.toolText}
            </button>
          ))}
          <button type="button" className="image-annotator-button" data-action="add-shape" hidden={!view.canAddShape}>
            {view.labels.addShape}
          </button>
        </div>
        <div className="image-annotator-colors" role="group" aria-label={view.labels.colorGroup}>
          {view.colors.map(swatch => (
            <button
              key={swatch.value}
              type="button"
              className="image-annotator-color"
              data-color={swatch.value}
              aria-label={swatch.label}
              aria-pressed={view.color === swatch.value ? 'true' : 'false'}
              disabled={view.locked}
            />
          ))}
        </div>
        <div className="image-annotator-history">
          <button type="button" className="image-annotator-button" data-action="undo" disabled={view.locked} aria-disabled={view.canUndo ? undefined : 'true'}>
            {view.labels.undo}
          </button>
          <button type="button" className="image-annotator-button" data-action="redo" disabled={view.locked} aria-disabled={view.canRedo ? undefined : 'true'}>
            {view.labels.redo}
          </button>
          <button type="button" className="image-annotator-button" data-action="clear" disabled={view.locked} aria-disabled={view.canClear ? undefined : 'true'}>
            {view.labels.clear}
          </button>
        </div>
      </div>
      <div className="image-annotator-stage">
        <img
          className="image-annotator-picture"
          crossOrigin={view.crossOrigin}
          src={view.src || undefined}
          alt={view.alt}
          draggable={false}
          hidden={!view.hasImage}
        />
        <svg className="image-annotator-svg" viewBox={view.viewBox} role="img" aria-label={view.drawingLabel}>
          <g className="image-annotator-items">
            {view.items.map(item => {
              if (item.kind === 'path') {
                return <path key={item.id} d={item.path} fill="none" stroke={item.color} strokeWidth={item.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
              }
              if (item.kind === 'arrow') {
                return (
                  <g key={item.id}>
                    <line x1={item.x1} y1={item.y1} x2={item.x2} y2={item.y2} stroke={item.color} strokeWidth={item.strokeWidth} strokeLinecap="round" />
                    <polygon points={arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)} fill={item.color} />
                  </g>
                )
              }
              if (item.kind === 'rect') {
                return <rect key={item.id} x={item.x} y={item.y} width={item.width} height={item.height} fill="none" stroke={item.color} strokeWidth={item.strokeWidth} />
              }
              return (
                <text key={item.id} fill={item.color} fontSize={item.fontSize} fontWeight="600">
                  {item.lines.map((line, index) => <tspan key={index} x={line.x} y={line.y}>{line.text}</tspan>)}
                </text>
              )
            })}
          </g>
          <path className="image-annotator-live" fill="none" stroke={view.color} strokeWidth={view.strokeWidth} strokeLinecap="round" strokeLinejoin="round" d={view.livePath} />
          <g className="image-annotator-live-group">
            {view.liveShape?.kind === 'arrow' && (
              <line x1={view.liveShape.x1} y1={view.liveShape.y1} x2={view.liveShape.x2} y2={view.liveShape.y2} stroke={view.color} strokeWidth={view.strokeWidth} strokeDasharray="6 4" />
            )}
            {view.liveShape?.kind === 'rect' && (
              <rect x={view.liveShape.x} y={view.liveShape.y} width={view.liveShape.width} height={view.liveShape.height} fill="none" stroke={view.color} strokeWidth={view.strokeWidth} strokeDasharray="6 4" />
            )}
          </g>
        </svg>
        <p className="image-annotator-empty" hidden={view.hasImage}>{view.labels.emptyImage}</p>
      </div>
      <label htmlFor={`${id}-note`} className="image-annotator-note-label">{view.labels.noteLabel}</label>
      <div className="image-annotator-note-row">
        <input
          id={`${id}-note`}
          type="text"
          className="image-annotator-note-input"
          maxLength={140}
          placeholder={view.labels.notePlaceholder}
          defaultValue={view.noteText}
          disabled={field.disabled}
          readOnly={field.readOnly}
        />
        <button type="button" className="image-annotator-button" data-action="add-note" disabled={view.locked} aria-disabled={view.canDraw ? undefined : 'true'}>
          {view.labels.addNote}
        </button>
      </div>
      <ul className="image-annotator-list" hidden={view.items.length === 0}>
        {view.items.map(item => (
          <li key={item.id} className="image-annotator-list-item">
            <button type="button" className="image-annotator-item" data-item-id={item.id} aria-label={view.labels.moveItem(item.label)} disabled={view.locked}>
              {item.label}
            </button>
            <button type="button" className="image-annotator-remove-item" data-item-id={item.id} aria-label={view.labels.removeItem(item.label)} disabled={view.locked}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <input
        id={`${id}-file`}
        type="file"
        className="image-annotator-file"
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
      {field.description && <p id={`${id}-description`} className="image-annotator-description">{field.description}</p>}
      <p id={`${id}-error`} className="image-annotator-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="image-annotator-status" role="status">{view.status}</p>
    </div>
  )
}
