<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
  import type { ImageCropperOptions } from '@umstack/core'
  import type { ImageCropperProps } from './image-cropper.js'
  import '@umstack/core/css/image-cropper'

  let {
    value,
    defaultValue,
    src,
    aspectRatio,
    minZoom,
    maxZoom,
    accept,
    labels,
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
  }: ImageCropperProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-image-cropper`
  function fieldOptions(): ImageCropperOptions {
    return {
      value,
      defaultValue,
      src,
      aspectRatio,
      minZoom,
      maxZoom,
      accept,
      labels,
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

  const fieldState = new ImageCropperState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncImageCropper(root, view)
  })

  onMount(() => connectImageCropper(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('image-cropper', className as string | undefined)}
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
    <label id={`${id}-label`} for={`${id}-file`} class="image-cropper-label">{label}</label>
  {/if}
  <div class="image-cropper-stage" aria-label={view.labels.stageLabel}>
    <img
      class="image-cropper-image"
      src={view.hasImage ? view.src : undefined}
      alt=""
      draggable={false}
      hidden={!view.hasImage}
    />
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class="image-cropper-frame"
      role="application"
      tabindex={view.canEdit ? 0 : -1}
      aria-label={view.labels.cropFrameLabel}
      hidden={!view.hasImage}
    ></div>
    <p class="image-cropper-empty" hidden={view.hasImage}>{view.labels.empty}</p>
  </div>
  <div class="image-cropper-controls">
    <button type="button" class="image-cropper-button" data-action="choose" disabled={view.locked}>
      {view.hasImage ? view.labels.replaceImage : view.labels.chooseImage}
    </button>
    <button type="button" class="image-cropper-button" data-action="rotate-left" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
      {view.labels.rotateLeft}
    </button>
    <button type="button" class="image-cropper-button" data-action="rotate-right" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
      {view.labels.rotateRight}
    </button>
    <button type="button" class="image-cropper-button" data-action="flip" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'} aria-pressed={view.flipX ? 'true' : 'false'}>
      {view.labels.flipHorizontal}
    </button>
    <button type="button" class="image-cropper-button" data-action="reset" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
      {view.labels.resetCrop}
    </button>
    <button type="button" class="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canEdit ? undefined : 'true'}>
      {view.labels.removeImage}
    </button>
    <label class="image-cropper-zoom-field" for={`${id}-zoom`}>
      <span class="image-cropper-zoom-label">{view.labels.zoom} {view.zoomPercent}%</span>
      <input
        id={`${id}-zoom`}
        type="range"
        class="image-cropper-zoom"
        min={view.minZoom}
        max={view.maxZoom}
        step="0.05"
        value={view.zoom}
        disabled={!view.canEdit}
        aria-label={view.labels.zoom}
      />
    </label>
  </div>
  <input
    id={`${id}-file`}
    type="file"
    class="image-cropper-file"
    accept={view.accept}
    {disabled}
    required={view.behavior === 'native' && view.inputRequired}
    aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
    aria-describedby={view.describedBy}
    aria-invalid={view.error ? 'true' : undefined}
  />
  <input type="hidden" class="image-cropper-value" {name} value={view.value} {disabled} />
  {#if description}
    <p id={`${id}-description`} class="image-cropper-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="image-cropper-status" role="status">{view.status}</p>
</div>
