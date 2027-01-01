<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { BarcodeScannerState, cls, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
  import type { BarcodeScannerOptions } from '@umstack/core'
  import type { BarcodeScannerProps } from './barcode-scanner.js'
  import { useI18n } from './i18n.svelte.js'
  import '@umstack/core/css/barcode-scanner'

  let {
    value,
    defaultValue,
    formats,
    continuous,
    scanInterval,
    placeholder,
    pattern,
    mediaProvider,
    detect,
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
    onScan,
    class: className,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest
  }: BarcodeScannerProps = $props()

  const componentId = $props.id()
  const id = `${componentId}-barcode-scanner`
  const contextI18n = useI18n()
  const i18n = $derived(propsI18n ?? contextI18n.current)
  function fieldOptions(): BarcodeScannerOptions {
    return {
      value,
      defaultValue,
      formats,
      continuous,
      scanInterval,
      placeholder,
      pattern,
      mediaProvider,
      detect,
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

  const fieldState = new BarcodeScannerState(id, untrack(fieldOptions))
  let version = $state(0)
  let root: HTMLDivElement | undefined = $state()

  const view = $derived.by(() => {
    version
    fieldState.sync(fieldOptions())
    return fieldState.view
  })

  $effect(() => {
    if (root) syncBarcodeScanner(root, view, fieldState.stream)
  })

  onMount(() => connectBarcodeScanner(root!, fieldState, {
    onValueChange: next => onValueChange?.(next),
    onScan: result => onScan?.(result),
    render: () => { version++ },
  }))
</script>

<div
  {...rest}
  bind:this={root}
  class={cls('barcode-scanner', className as string | undefined)}
  role="group"
  aria-label={view.groupLabel}
  aria-labelledby={view.groupLabelledby}
  data-variant={variant}
  data-radius={radius}
  data-scanning={view.scanning ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-readonly={readOnly ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-invalid={view.error ? 'true' : undefined}
>
  {#if label}
    <label id={`${id}-label`} for={`${id}-input`} class="barcode-scanner-label">{label}</label>
  {/if}
  <div class="barcode-scanner-row">
    <input
      id={`${id}-input`}
      type="text"
      class="barcode-scanner-input"
      {name}
      autocomplete="off"
      spellcheck={false}
      placeholder={view.placeholder}
      pattern={view.pattern}
      value={view.value}
      {disabled}
      readonly={readOnly}
      required={view.behavior === 'native' && view.inputRequired}
      aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
      aria-label={label ? undefined : view.labels.inputLabel}
      aria-describedby={view.describedBy}
      aria-invalid={view.error ? 'true' : undefined}
    />
    <div class="barcode-scanner-actions">
      <button type="button" class="barcode-scanner-button" data-action="scan" hidden={view.scanning || view.busy || !view.canScan} disabled={view.locked}>
        {view.labels.startScan}
      </button>
      <button type="button" class="barcode-scanner-button" data-action="stop" hidden={!view.scanning && !view.busy} disabled={view.locked}>
        {view.labels.stopScan}
      </button>
      <button type="button" class="barcode-scanner-button" data-action="image" hidden={!view.canScan} disabled={view.locked}>
        {view.labels.scanFromImage}
      </button>
      <button type="button" class="barcode-scanner-button" data-action="clear" disabled={view.locked} aria-disabled={view.canClear ? undefined : 'true'}>
        {view.labels.clear}
      </button>
    </div>
  </div>
  <div class="barcode-scanner-viewport" hidden={!view.scanning}>
    <video class="barcode-scanner-video" playsinline muted autoplay aria-label={view.labels.livePreviewLabel}></video>
    <div class="barcode-scanner-reticle" aria-hidden="true"></div>
  </div>
  <input type="file" class="barcode-scanner-file" accept="image/*" tabindex={-1} aria-hidden="true" {disabled} />
  <p id={`${id}-hint`} class="barcode-scanner-hint" hidden={!view.hint}>{view.hint}</p>
  <p id={`${id}-device-error`} class="barcode-scanner-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
  {#if description}
    <p id={`${id}-description`} class="barcode-scanner-description">{description}</p>
  {/if}
  <p id={`${id}-error`} class="barcode-scanner-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
  <p class="barcode-scanner-status" role="status">{view.status}</p>
</div>
