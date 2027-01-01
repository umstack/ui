<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import {
    arrowHeadPoints,
    cls,
    connectImageAnnotator,
    ImageAnnotatorState,
    syncImageAnnotator,
  } from '@umstack/core'
  import type { ImageAnnotatorOptions } from '@umstack/core'
  import type { ImageAnnotatorProps } from './image-annotator.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/image-annotator'

  let {
    value,
    defaultValue,
    src,
    alt,
    maxDimension,
    outputType,
    maxSize,
    accept,
    colors,
    strokeWidth,
    labels,
    i18n: propsI18n,
    required,
    disabled,
    readOnly,
    label,
    description,
    errorMessage,
    validationBehavior,
    variant = 'flat',
    radius,
    name,
    onValueChange,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: ImageAnnotatorProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-image-annotator`
  const tools = ['pen', 'arrow', 'rect', 'text'] as const
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): ImageAnnotatorOptions {
    return {
      value,
      defaultValue,
      src,
      alt,
      maxDimension,
      outputType,
      maxSize,
      accept,
      colors,
      strokeWidth,
      labels,
      i18n,
      required,
      disabled,
      readOnly,
      label,
      description,
      errorMessage,
      validationBehavior,
      ariaLabel: ariaLabel ?? undefined,
      ariaLabelledby: ariaLabelledby ?? undefined,
      ariaDescribedby: ariaDescribedby ?? undefined,
    }
  }

  const fieldState = new ImageAnnotatorState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncImageAnnotator(root, view)
  })

  onMount(() => connectImageAnnotator(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('image-annotator', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-radius={radius}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-file`} class="image-annotator-label">{label}</label>
  {/if}
  <div class="image-annotator-toolbar">
    <div class="image-annotator-tools">
      <button type="button" class="image-annotator-button" data-action="choose" disabled={view.locked}>
        {view.labels.chooseImage}
      </button>
      {#each tools as tool (tool)}
        <button
          type="button"
          class="image-annotator-button"
          data-action="tool"
          data-tool={tool}
          disabled={view.locked}
          aria-pressed={view.tool === tool ? 'true' : 'false'}
        >
          {tool === 'pen' ? view.labels.toolPen : tool === 'arrow' ? view.labels.toolArrow : tool === 'rect' ? view.labels.toolRect : view.labels.toolText}
        </button>
      {/each}
      <button type="button" class="image-annotator-button" data-action="add-shape" hidden={!view.canAddShape}>
        {view.labels.addShape}
      </button>
    </div>
    <div class="image-annotator-colors" role="group" aria-label={view.labels.colorGroup}>
      {#each view.colors as swatch (swatch.value)}
        <button
          type="button"
          class="image-annotator-color"
          data-color={swatch.value}
          aria-label={swatch.label}
          aria-pressed={view.color === swatch.value ? 'true' : 'false'}
          disabled={view.locked}
        ></button>
      {/each}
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
      crossorigin={view.crossOrigin}
      src={view.src || undefined}
      alt={view.alt}
      draggable={false}
      hidden={!view.hasImage}
    />
    <svg class="image-annotator-svg" viewBox={view.viewBox} role="img" aria-label={view.drawingLabel}>
      <g class="image-annotator-items">
        {#each view.items as item (item.id)}
          {#if item.kind === 'path'}
            <path d={item.path} fill="none" stroke={item.color} stroke-width={item.strokeWidth} stroke-linecap="round" stroke-linejoin="round" />
          {:else if item.kind === 'arrow'}
            <g>
              <line x1={item.x1} y1={item.y1} x2={item.x2} y2={item.y2} stroke={item.color} stroke-width={item.strokeWidth} stroke-linecap="round" />
              <polygon points={arrowHeadPoints(item.x1, item.y1, item.x2, item.y2)} fill={item.color} />
            </g>
          {:else if item.kind === 'rect'}
            <rect x={item.x} y={item.y} width={item.width} height={item.height} fill="none" stroke={item.color} stroke-width={item.strokeWidth} />
          {:else}
            <text fill={item.color} font-size={item.fontSize} font-weight="600">
              {#each item.lines as line, index (index)}<tspan x={line.x} y={line.y}>{line.text}</tspan>{/each}
            </text>
          {/if}
        {/each}
      </g>
      <path class="image-annotator-live" fill="none" stroke={view.color} stroke-width={view.strokeWidth} stroke-linecap="round" stroke-linejoin="round" d={view.livePath} />
      <g class="image-annotator-live-group">
        {#if view.liveShape?.kind === 'arrow'}
          <line x1={view.liveShape.x1} y1={view.liveShape.y1} x2={view.liveShape.x2} y2={view.liveShape.y2} stroke={view.color} stroke-width={view.strokeWidth} stroke-dasharray="6 4" />
        {:else if view.liveShape?.kind === 'rect'}
          <rect x={view.liveShape.x} y={view.liveShape.y} width={view.liveShape.width} height={view.liveShape.height} fill="none" stroke={view.color} stroke-width={view.strokeWidth} stroke-dasharray="6 4" />
        {/if}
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
      maxlength={140}
      placeholder={view.labels.notePlaceholder}
      value={view.noteText}
      {disabled}
      readonly={readOnly}
    />
    <button type="button" class="image-annotator-button" data-action="add-note" disabled={view.locked} aria-disabled={view.canDraw ? undefined : 'true'}>
      {view.labels.addNote}
    </button>
  </div>
  <ul class="image-annotator-list" hidden={view.items.length === 0}>
    {#each view.items as item (item.id)}
      <li class="image-annotator-list-item">
        <button type="button" class="image-annotator-item" data-item-id={item.id} aria-label={view.labels.moveItem(item.label)} disabled={view.locked}>{item.label}</button>
        <button type="button" class="image-annotator-remove-item" data-item-id={item.id} aria-label={view.labels.removeItem(item.label)} disabled={view.locked}>×</button>
      </li>
    {/each}
  </ul>
  <input
    id={`${id}-file`}
    type="file"
    class="image-annotator-file"
    data-name={name}
    accept={view.accept}
    aria-label={view.groupLabel}
    aria-labelledby={view.groupLabelledby}
    {disabled}
    required={view.behavior === 'native' && view.inputRequired}
    aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
    aria-describedby={view.describedBy}
    aria-invalid={view.error ? 'true' : undefined}
  />
  {#if description}
    <p id={`${id}-description`} class="image-annotator-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="image-annotator-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="image-annotator-status" role="status">{view.status}</p>
</div>
