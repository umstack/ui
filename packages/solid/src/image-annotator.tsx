import { createEffect, createMemo, createSignal, createUniqueId, For, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import {
  arrowHeadPoints,
  connectImageAnnotator,
  ImageAnnotatorState,
  syncImageAnnotator,
} from '@umstack/core'
import type { I18nContextValue, ImageAnnotationDocument, ImageAnnotatorOptions, ImageAnnotatorVariant, Radius } from '@umstack/core'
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

type FieldOptions = Omit<ImageAnnotatorOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface ImageAnnotatorProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: ImageAnnotatorVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: ImageAnnotationDocument | null) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined
const tools = ['pen', 'arrow', 'rect', 'text'] as const

const fieldOptions = (props: ImageAnnotatorProps, i18n: I18nContextValue): ImageAnnotatorOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  src: props.src,
  alt: props.alt,
  maxDimension: props.maxDimension,
  outputType: props.outputType,
  maxSize: props.maxSize,
  accept: props.accept,
  colors: props.colors,
  strokeWidth: props.strokeWidth,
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

export function ImageAnnotator(props: ImageAnnotatorProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'src', 'alt', 'maxDimension', 'outputType', 'maxSize', 'accept', 'colors', 'strokeWidth', 'labels', 'i18n',
    'required', 'disabled', 'readOnly', 'label', 'description', 'errorMessage', 'validationBehavior',
    'aria-label', 'aria-labelledby', 'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-image-annotator`
  const state = untrack(() => new ImageAnnotatorState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncImageAnnotator(root, current) })
  onSettled(() => {
    let connected = false
    const disconnect = connectImageAnnotator(root!, state, {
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
      class={['image-annotator', props.class]}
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
        <label id={`${id}-label`} for={`${id}-file`} class="image-annotator-label">{props.label}</label>
      </Show>
      <div class="image-annotator-toolbar">
        <div class="image-annotator-tools">
          <button type="button" class="image-annotator-button" data-action="choose" disabled={view().locked}>
            {view().labels.chooseImage}
          </button>
          <For each={tools}>
            {tool => (
              <button
                type="button"
                class="image-annotator-button"
                data-action="tool"
                data-tool={tool}
                disabled={view().locked}
                aria-pressed={view().tool === tool ? 'true' : 'false'}
              >
                {tool === 'pen' ? view().labels.toolPen : tool === 'arrow' ? view().labels.toolArrow : tool === 'rect' ? view().labels.toolRect : view().labels.toolText}
              </button>
            )}
          </For>
          <button type="button" class="image-annotator-button" data-action="add-shape" hidden={!view().canAddShape}>
            {view().labels.addShape}
          </button>
        </div>
        <div class="image-annotator-colors" role="group" aria-label={view().labels.colorGroup}>
          <For each={view().colors}>
            {swatch => (
              <button
                type="button"
                class="image-annotator-color"
                data-color={swatch.value}
                aria-label={swatch.label}
                aria-pressed={view().color === swatch.value ? 'true' : 'false'}
                disabled={view().locked}
              />
            )}
          </For>
        </div>
        <div class="image-annotator-history">
          <button type="button" class="image-annotator-button" data-action="undo" disabled={view().locked} aria-disabled={view().canUndo ? undefined : 'true'}>
            {view().labels.undo}
          </button>
          <button type="button" class="image-annotator-button" data-action="redo" disabled={view().locked} aria-disabled={view().canRedo ? undefined : 'true'}>
            {view().labels.redo}
          </button>
          <button type="button" class="image-annotator-button" data-action="clear" disabled={view().locked} aria-disabled={view().canClear ? undefined : 'true'}>
            {view().labels.clear}
          </button>
        </div>
      </div>
      <div class="image-annotator-stage">
        <img class="image-annotator-picture" crossorigin={view().crossOrigin} src={view().src || undefined} alt={view().alt} draggable="false" hidden={!view().hasImage} />
        <svg class="image-annotator-svg" viewBox={view().viewBox} role="img" aria-label={view().drawingLabel}>
          <g class="image-annotator-items">
            <For each={view().items}>
              {item => (
                item.kind === 'path'
                  ? <path d={item.path} fill="none" stroke={item.color} stroke-width={String(item.strokeWidth)} stroke-linecap="round" stroke-linejoin="round" />
                  : item.kind === 'arrow'
                    ? (
                        <g>
                          <line x1={String(item.x1)} y1={String(item.y1)} x2={String(item.x2)} y2={String(item.y2)} stroke={item.color} stroke-width={String(item.strokeWidth)} stroke-linecap="round" />
                          <polygon points={arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)} fill={item.color} />
                        </g>
                      )
                    : item.kind === 'rect'
                      ? <rect x={String(item.x)} y={String(item.y)} width={String(item.width)} height={String(item.height)} fill="none" stroke={item.color} stroke-width={String(item.strokeWidth)} />
                      : (
                          <text fill={item.color} font-size={String(item.fontSize)} font-weight="600">
                            <For each={item.lines}>{line => <tspan x={String(line.x)} y={String(line.y)}>{line.text}</tspan>}</For>
                          </text>
                        )
              )}
            </For>
          </g>
          <path class="image-annotator-live" fill="none" stroke={view().color} stroke-width={String(view().strokeWidth)} stroke-linecap="round" stroke-linejoin="round" d={view().livePath} />
          <g class="image-annotator-live-group">
            <Show when={view().liveShape?.kind === 'arrow'}>
              <line
                x1={String(view().liveShape?.kind === 'arrow' ? (view().liveShape as { x1: number }).x1 : 0)}
                y1={String(view().liveShape?.kind === 'arrow' ? (view().liveShape as { y1: number }).y1 : 0)}
                x2={String(view().liveShape?.kind === 'arrow' ? (view().liveShape as { x2: number }).x2 : 0)}
                y2={String(view().liveShape?.kind === 'arrow' ? (view().liveShape as { y2: number }).y2 : 0)}
                stroke={view().color}
                stroke-width={String(view().strokeWidth)}
                stroke-dasharray="6 4"
              />
            </Show>
            <Show when={view().liveShape?.kind === 'rect'}>
              <rect
                x={String(view().liveShape?.kind === 'rect' ? (view().liveShape as { x: number }).x : 0)}
                y={String(view().liveShape?.kind === 'rect' ? (view().liveShape as { y: number }).y : 0)}
                width={String(view().liveShape?.kind === 'rect' ? (view().liveShape as { width: number }).width : 0)}
                height={String(view().liveShape?.kind === 'rect' ? (view().liveShape as { height: number }).height : 0)}
                fill="none"
                stroke={view().color}
                stroke-width={String(view().strokeWidth)}
                stroke-dasharray="6 4"
              />
            </Show>
          </g>
        </svg>
        <p class="image-annotator-empty" hidden={view().hasImage}>{view().labels.emptyImage}</p>
      </div>
      <label for={`${id}-note`} class="image-annotator-note-label">{view().labels.noteLabel}</label>
      <div class="image-annotator-note-row">
        <input
          id={`${id}-note`}
          type="text"
          class="image-annotator-note-input"
          maxlength={140}
          placeholder={view().labels.notePlaceholder}
          value={view().noteText}
          disabled={props.disabled}
          readonly={props.readOnly}
        />
        <button type="button" class="image-annotator-button" data-action="add-note" disabled={view().locked} aria-disabled={view().canDraw ? undefined : 'true'}>
          {view().labels.addNote}
        </button>
      </div>
      <ul class="image-annotator-list" hidden={view().items.length === 0}>
        <For each={view().items} keyed={item => item.id}>
          {item => (
            <li class="image-annotator-list-item">
              <button type="button" class="image-annotator-item" data-item-id={item().id} aria-label={view().labels.moveItem(item().label)} disabled={view().locked}>
                {item().label}
              </button>
              <button type="button" class="image-annotator-remove-item" data-item-id={item().id} aria-label={view().labels.removeItem(item().label)} disabled={view().locked}>
                ×
              </button>
            </li>
          )}
        </For>
      </ul>
      <input
        id={`${id}-file`}
        type="file"
        class="image-annotator-file"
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
        <p id={`${id}-description`} class="image-annotator-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="image-annotator-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="image-annotator-status" role="status">{view().status}</p>
    </div>
  )
}
