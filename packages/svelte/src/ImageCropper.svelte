<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { cls, connectImageCropper, ImageCropperState, syncImageCropper } from '@umstack/core'
  import type { ImageCropperOptions } from '@umstack/core'
  import type { ImageCropperProps } from './image-cropper.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/image-cropper'

  let {
    value,
    defaultValue,
    src,
    aspectRatio,
    maxDimension,
    outputType,
    maxSize,
    accept,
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
  }: ImageCropperProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-image-cropper`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): ImageCropperOptions {
    return {
      value,
      defaultValue,
      src,
      aspectRatio,
      maxDimension,
      outputType,
      maxSize,
      accept,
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
  <div class="image-cropper-stage" role="group" aria-label={view.labels.stageLabel}>
    <div class="image-cropper-canvas" dir="ltr" hidden={!view.hasImage}>
      <img class="image-cropper-image" crossorigin={view.crossOrigin} src={view.src || undefined} alt="" draggable={false} />
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        class="image-cropper-frame"
        role="application"
        tabindex={view.canEdit ? 0 : -1}
        aria-label={view.labels.cropFrameLabel}
        hidden={!view.ready}
      >
        <span class="image-cropper-handle" aria-hidden="true"></span>
      </div>
    </div>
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
    <button type="button" class="image-cropper-button" data-action="remove" disabled={view.locked} aria-disabled={view.canRemove ? undefined : 'true'}>
      {view.labels.removeImage}
    </button>
    <label class="image-cropper-size-field" for={`${id}-width`}>
      <span>{view.fixedShape ? view.labels.size : view.labels.width}</span>
      <input
        id={`${id}-width`}
        type="range"
        class="image-cropper-size"
        data-side="width"
        min={5}
        max={view.maxWidthPercent}
        value={view.widthPercent}
        aria-valuetext={`${view.widthPercent}%`}
        disabled={!view.canEdit}
      />
    </label>
    <label class="image-cropper-size-field" for={`${id}-height`} hidden={view.fixedShape}>
      <span>{view.labels.height}</span>
      <input
        id={`${id}-height`}
        type="range"
        class="image-cropper-size"
        data-side="height"
        min={5}
        max={100}
        value={view.heightPercent}
        aria-valuetext={`${view.heightPercent}%`}
        disabled={!view.canEdit}
      />
    </label>
    <span class="image-cropper-result" hidden={!view.resultText}>{view.resultText}</span>
  </div>
  <input
    id={`${id}-file`}
    type="file"
    class="image-cropper-file"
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
    <p id={`${id}-description`} class="image-cropper-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="image-cropper-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="image-cropper-status" role="status">{view.status}</p>
</div>
