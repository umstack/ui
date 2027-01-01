import { ref } from '@remix-run/component'
import type { Handle, MixValue } from '@remix-run/component'
import { BarcodeScannerState, cls, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
import type { AccessibilityProps, BarcodeScanResult, BarcodeScannerOptions, BarcodeScannerVariant, I18nContextValue, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/barcode-scanner'

export type { BarcodeDetectorFn, BarcodeFormat, BarcodeScannerLabels, BarcodeScannerVariant, BarcodeScanResult } from '@umstack/core'

export interface BarcodeScannerProps
  extends AccessibilityProps, Omit<BarcodeScannerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: BarcodeScannerVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  onScan?: (result: BarcodeScanResult) => void
  class?: string
  mix?: MixValue<HTMLDivElement>
}

const fieldOptions = (props: BarcodeScannerProps, contextI18n: I18nContextValue): BarcodeScannerOptions => ({
  ...props,
  i18n: props.i18n ?? contextI18n,
  ariaLabel: props['aria-label'],
  ariaLabelledby: props['aria-labelledby'],
  ariaDescribedby: props['aria-describedby'],
})

export function BarcodeScanner(handle: Handle<BarcodeScannerProps>) {
  const contextI18n = useI18n(handle)
  const id = `${handle.id}-barcode-scanner`
  const state = new BarcodeScannerState(id, fieldOptions(handle.props, contextI18n()))
  let root: HTMLDivElement | undefined
  const bind = ref((node: HTMLDivElement, signal) => {
    root = node
    const disconnect = connectBarcodeScanner(node, state, {
      onValueChange: value => handle.props.onValueChange?.(value),
      onScan: result => handle.props.onScan?.(result),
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
    handle.queueTask(() => { if (root) syncBarcodeScanner(root, view, state.stream) })
    return (
      <div
        mix={[bind, ...(Array.isArray(props.mix) ? props.mix : props.mix ? [props.mix] : [])]}
        class={cls('barcode-scanner', props.class)}
        role="group"
        aria-label={view.groupLabel}
        aria-labelledby={view.groupLabelledby}
        data-variant={variant}
        data-radius={radius}
        data-scanning={view.scanning ? 'true' : undefined}
        data-disabled={props.disabled ? 'true' : undefined}
        data-readonly={props.readOnly ? 'true' : undefined}
        data-required={props.required ? 'true' : undefined}
        data-invalid={view.error ? 'true' : undefined}
      >
        {props.label && (
          <label id={`${id}-label`} for={`${id}-input`} class="barcode-scanner-label">{props.label}</label>
        )}
        <div class="barcode-scanner-row">
          <input
            id={`${id}-input`}
            type="text"
            class="barcode-scanner-input"
            name={props.name}
            autoComplete="off"
            spellCheck={false}
            placeholder={view.placeholder}
            pattern={view.pattern}
            value={view.value}
            disabled={props.disabled}
            readOnly={props.readOnly}
            required={view.behavior === 'native' && view.inputRequired}
            aria-required={view.behavior === 'aria' && view.inputRequired ? 'true' : undefined}
            aria-label={props.label ? undefined : view.labels.inputLabel}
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
          <video class="barcode-scanner-video" playsInline muted autoPlay aria-label={view.labels.livePreviewLabel} />
          <div class="barcode-scanner-reticle" aria-hidden="true" />
        </div>
        <input type="file" class="barcode-scanner-file" accept="image/*" tabIndex={-1} aria-hidden="true" disabled={props.disabled} />
        <p id={`${id}-hint`} class="barcode-scanner-hint" hidden={!view.hint}>{view.hint}</p>
        <p id={`${id}-device-error`} class="barcode-scanner-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
        {props.description && <p id={`${id}-description`} class="barcode-scanner-description">{props.description}</p>}
        <p id={`${id}-error`} class="barcode-scanner-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
        <p class="barcode-scanner-status" role="status">{view.status}</p>
      </div>
    )
  }
}
