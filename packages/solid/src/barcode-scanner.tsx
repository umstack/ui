import { createEffect, createMemo, createSignal, createUniqueId, flush, omit, onSettled, Show, untrack } from 'solid-js'
import type { JSX } from '@solidjs/web'
import { BarcodeScannerState, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
import type { BarcodeScanResult, BarcodeScannerOptions, BarcodeScannerVariant, I18nContextValue, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/barcode-scanner'

export type { BarcodeDetectorFn, BarcodeFormat, BarcodeScannerLabels, BarcodeScannerVariant, BarcodeScanResult } from '@umstack/core'

type FieldOptions = Omit<BarcodeScannerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface BarcodeScannerProps
  extends FieldOptions, Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: BarcodeScannerVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  onScan?: (result: BarcodeScanResult) => void
}

const text = (value: unknown) => typeof value === 'string' ? value : undefined

const fieldOptions = (props: BarcodeScannerProps, i18n: I18nContextValue): BarcodeScannerOptions => ({
  value: props.value,
  defaultValue: props.defaultValue,
  formats: props.formats,
  continuous: props.continuous,
  scanInterval: props.scanInterval,
  placeholder: props.placeholder,
  pattern: props.pattern,
  mediaProvider: props.mediaProvider,
  detect: props.detect,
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

export function BarcodeScanner(props: BarcodeScannerProps) {
  const contextI18n = useI18n()
  const i18n = () => props.i18n ?? contextI18n()
  const rest = omit(
    props,
    'value', 'defaultValue', 'formats', 'continuous', 'scanInterval', 'placeholder', 'pattern',
    'mediaProvider', 'detect', 'labels', 'i18n', 'required', 'disabled', 'readOnly', 'label',
    'description', 'errorMessage', 'validationBehavior', 'aria-label', 'aria-labelledby',
    'aria-describedby', 'variant', 'radius', 'name', 'onValueChange', 'onScan', 'class', 'ref',
  )
  const id = `${createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '-')}-barcode-scanner`
  const state = untrack(() => new BarcodeScannerState(id, fieldOptions(props, i18n())))
  const [version, setVersion] = createSignal(0)
  let root: HTMLDivElement | undefined

  const view = createMemo(() => {
    version()
    state.sync(fieldOptions(props, i18n()))
    return state.view
  })

  createEffect(view, current => { if (root) syncBarcodeScanner(root, current, state.stream) })
  onSettled(() => {
    let connected = false
    const disconnect = connectBarcodeScanner(root!, state, {
      onValueChange: value => props.onValueChange?.(value),
      onScan: result => props.onScan?.(result),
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
      class={['barcode-scanner', props.class]}
      role="group"
      aria-label={view().groupLabel}
      aria-labelledby={view().groupLabelledby}
      data-variant={props.variant ?? 'flat'}
      data-radius={props.radius}
      data-scanning={view().scanning ? 'true' : undefined}
      data-disabled={props.disabled ? 'true' : undefined}
      data-readonly={props.readOnly ? 'true' : undefined}
      data-required={props.required ? 'true' : undefined}
      data-invalid={view().error ? 'true' : undefined}
    >
      <Show when={props.label}>
        <label id={`${id}-label`} for={`${id}-input`} class="barcode-scanner-label">{props.label}</label>
      </Show>
      <div class="barcode-scanner-row">
        <input
          id={`${id}-input`}
          type="text"
          class="barcode-scanner-input"
          name={props.name}
          autocomplete="off"
          spellcheck="false"
          placeholder={view().placeholder}
          pattern={view().pattern}
          value={view().value}
          disabled={props.disabled}
          readonly={props.readOnly}
          required={view().behavior === 'native' && view().inputRequired}
          aria-required={view().behavior === 'aria' && view().inputRequired ? 'true' : undefined}
          aria-label={props.label ? undefined : view().labels.inputLabel}
          aria-describedby={view().describedBy}
          aria-invalid={view().error ? 'true' : undefined}
        />
        <div class="barcode-scanner-actions">
          <button type="button" class="barcode-scanner-button" data-action="scan" hidden={view().scanning || view().busy || !view().canScan} disabled={view().locked}>
            {view().labels.startScan}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="stop" hidden={!view().scanning && !view().busy} disabled={view().locked}>
            {view().labels.stopScan}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="image" hidden={!view().canScan} disabled={view().locked}>
            {view().labels.scanFromImage}
          </button>
          <button type="button" class="barcode-scanner-button" data-action="clear" disabled={view().locked} aria-disabled={view().canClear ? undefined : 'true'}>
            {view().labels.clear}
          </button>
        </div>
      </div>
      <div class="barcode-scanner-viewport" hidden={!view().scanning}>
        <video class="barcode-scanner-video" playsinline muted autoplay aria-label={view().labels.livePreviewLabel} />
        <div class="barcode-scanner-reticle" aria-hidden="true" />
      </div>
      <input type="file" class="barcode-scanner-file" accept="image/*" tabindex={-1} aria-hidden="true" disabled={props.disabled} />
      <p id={`${id}-hint`} class="barcode-scanner-hint" hidden={!view().hint}>{view().hint}</p>
      <p id={`${id}-device-error`} class="barcode-scanner-device-error" role="alert" hidden={!view().deviceError}>{view().deviceError}</p>
      <Show when={props.description}>
        <p id={`${id}-description`} class="barcode-scanner-description">{props.description}</p>
      </Show>
      <p id={`${id}-error`} class="barcode-scanner-error" aria-live="polite" hidden={!view().error}>{view().error}</p>
      <p class="barcode-scanner-status" role="status">{view().status}</p>
    </div>
  )
}
