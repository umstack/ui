import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import {
  arrowHeadPoints,
  cls,
  connectImageAnnotator,
  ImageAnnotatorState,
  syncImageAnnotator,
} from '@umstack/core'
import type { AccessibilityProps, I18nContextValue, ImageAnnotationDocument, ImageAnnotatorOptions, ImageAnnotatorVariant, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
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
  onValueChange?: (value: ImageAnnotationDocument | null) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: ImageAnnotatorProps, contextI18n: I18nContextValue): ImageAnnotatorOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function ImageAnnotator(handle: Handle<ImageAnnotatorProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-image-annotator`
  const state = new ImageAnnotatorState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectImageAnnotator(node, state, {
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
    handle.queueTask(() => { if (root) syncImageAnnotator(root, view) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('image-annotator', props.class)}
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
          <label id={`${id}-label`} for={`${id}-file`} class="image-annotator-label">{props.label}</label>
        )}
        <div class="image-annotator-toolbar">
          <div class="image-annotator-tools">
            <button type="button" class="image-annotator-button" data-action="choose" disabled={view.locked}>
              {view.labels.chooseImage}
            </button>
            {(['pen', 'arrow', 'rect', 'text'] as const).map(tool => (
              <button
                key={tool}
                type="button"
                class="image-annotator-button"
                data-action="tool"
                data-tool={tool}
                disabled={view.locked}
                aria-pressed={view.tool === tool ? 'true' : 'false'}
              >
                {tool === 'pen' ? view.labels.toolPen : tool === 'arrow' ? view.labels.toolArrow : tool === 'rect' ? view.labels.toolRect : view.labels.toolText}
              </button>
            ))}
            <button type="button" class="image-annotator-button" data-action="add-shape" hidden={!view.canAddShape}>
              {view.labels.addShape}
            </button>
          </div>
          <div class="image-annotator-colors" role="group" aria-label={view.labels.colorGroup}>
            {view.colors.map(swatch => (
              <button
                key={swatch.value}
                type="button"
                class="image-annotator-color"
                data-color={swatch.value}
                aria-label={swatch.label}
                aria-pressed={view.color === swatch.value ? 'true' : 'false'}
                disabled={view.locked}
              />
            ))}
          </div>
          <div class="image-annotator-history">
            <button type="button" class="image-annotator-button" data-action="undo" disabled={view.locked} aria-disabled={view.canUndo ? undefined : 'true'}>
              {view.labels.undo}
            </button>
            <button type="button" class="image-annotator-button" data-action="redo" disabled={view.locked} aria-disabled={view.canRedo ? undefined : 'true'}>
              {view.labels.redo}
            </button>
            <button type="button" class="image-annotator-button" data-action="clear" disabled={view.locked} aria-disabled={view.canClear ? undefined : 'true'}>
              {view.labels.clear}
            </button>
          </div>
        </div>
        <div class="image-annotator-stage">
          <img
            class="image-annotator-picture"
            crossOrigin={view.crossOrigin}
            src={view.src || undefined}
            alt={view.alt}
            draggable={false}
            hidden={!view.hasImage}
          />
          <svg class="image-annotator-svg" viewBox={view.viewBox} role="img" aria-label={view.drawingLabel}>
            <g class="image-annotator-items">
              {view.items.map(item => {
                if (item.kind === 'path') {
                  return <path key={item.id} d={item.path} fill="none" stroke={item.color} stroke-width={String(item.strokeWidth)} stroke-linecap="round" stroke-linejoin="round" />
                }
                if (item.kind === 'arrow') {
                  return (
                    <g key={item.id}>
                      <line x1={String(item.x1)} y1={String(item.y1)} x2={String(item.x2)} y2={String(item.y2)} stroke={item.color} stroke-width={String(item.strokeWidth)} stroke-linecap="round" />
                      <polygon points={arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)} fill={item.color} />
                    </g>
                  )
                }
                if (item.kind === 'rect') {
                  return <rect key={item.id} x={String(item.x)} y={String(item.y)} width={String(item.width)} height={String(item.height)} fill="none" stroke={item.color} stroke-width={String(item.strokeWidth)} />
                }
                return (
                  <text key={item.id} fill={item.color} font-size={String(item.fontSize)} font-weight="600">
                    {item.lines.map((line, index) => <tspan key={index} x={String(line.x)} y={String(line.y)}>{line.text}</tspan>)}
                  </text>
                )
              })}
            </g>
            <path class="image-annotator-live" fill="none" stroke={view.color} stroke-width={String(view.strokeWidth)} stroke-linecap="round" stroke-linejoin="round" d={view.livePath} />
            <g class="image-annotator-live-group">
              {view.liveShape?.kind === 'arrow' && (
                <line x1={String(view.liveShape.x1)} y1={String(view.liveShape.y1)} x2={String(view.liveShape.x2)} y2={String(view.liveShape.y2)} stroke={view.color} stroke-width={String(view.strokeWidth)} stroke-dasharray="6 4" />
              )}
              {view.liveShape?.kind === 'rect' && (
                <rect x={String(view.liveShape.x)} y={String(view.liveShape.y)} width={String(view.liveShape.width)} height={String(view.liveShape.height)} fill="none" stroke={view.color} stroke-width={String(view.strokeWidth)} stroke-dasharray="6 4" />
              )}
            </g>
          </svg>
          <p class="image-annotator-empty" hidden={view.hasImage}>{view.labels.emptyImage}</p>
        </div>
        <label for={`${id}-note`} class="image-annotator-note-label">{view.labels.noteLabel}</label>
        <div class="image-annotator-note-row">
          <input
            id={`${id}-note`}
            type="text"
            class="image-annotator-note-input"
            maxLength={140}
            placeholder={view.labels.notePlaceholder}
            value={view.noteText}
            disabled={props.disabled}
            readOnly={props.readOnly}
          />
          <button type="button" class="image-annotator-button" data-action="add-note" disabled={view.locked} aria-disabled={view.canDraw ? undefined : 'true'}>
            {view.labels.addNote}
          </button>
        </div>
        <ul class="image-annotator-list" hidden={view.items.length === 0}>
          {view.items.map(item => (
            <li key={item.id} class="image-annotator-list-item">
              <button type="button" class="image-annotator-item" data-item-id={item.id} aria-label={view.labels.moveItem(item.label)} disabled={view.locked}>
                {item.label}
              </button>
              <button type="button" class="image-annotator-remove-item" data-item-id={item.id} aria-label={view.labels.removeItem(item.label)} disabled={view.locked}>
                ×
              </button>
            </li>
          ))}
        </ul>
        <input
          id={`${id}-file`}
          type="file"
          class="image-annotator-file"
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
        {props.description && <p id={`${id}-description`} class="image-annotator-description">{props.description}</p>}
        <p id={`${id}-error`} class="image-annotator-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="image-annotator-status" role="status">{view.status}</p>
      </div>
    )
  }
}
