<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { CameraCaptureState, cls, connectCameraCapture, syncCameraCapture } from '@umstack/core'
  import type { CameraCaptureOptions } from '@umstack/core'
  import type { CameraCaptureProps } from './camera-capture.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/camera-capture'

  let {
    value,
    defaultValue,
    src,
    facingMode,
    accept,
    maxSize,
    maxDimension,
    mediaProvider,
    captureFrame,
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
  }: CameraCaptureProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-camera-capture`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): CameraCaptureOptions {
    return {
      value,
      defaultValue,
      src,
      facingMode,
      accept,
      maxSize,
      maxDimension,
      mediaProvider,
      captureFrame,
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

  const fieldState = new CameraCaptureState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncCameraCapture(root, view, fieldState.stream)
  })

  onMount(() => connectCameraCapture(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('camera-capture', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-radius={radius}
  data-phase={view.phase}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-file`} class="camera-capture-label">{label}</label>
  {/if}
  <div class="camera-capture-stage">
    <video
      class="camera-capture-video"
      playsinline
      muted
      autoplay
      aria-label={view.labels.livePreviewLabel}
      hidden={!view.cameraActive}
    ></video>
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
  <p id={`${id}-device-error`} class="camera-capture-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
  {#if description}
    <p id={`${id}-description`} class="camera-capture-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="camera-capture-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="camera-capture-status" role="status">{view.status}</p>
</div>
