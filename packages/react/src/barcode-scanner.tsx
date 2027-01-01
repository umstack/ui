import { useEffect, useId, useRef, useState, type Ref } from 'react'
import { BarcodeScannerState, cls, connectBarcodeScanner, syncBarcodeScanner } from '@umstack/core'
import type { AccessibilityProps, BarcodeScannerOptions, BarcodeScannerVariant, BarcodeScanResult, Radius } from '@umstack/core'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'
import '@umstack/core/css/barcode-scanner'

export type { BarcodeDetectorFn, BarcodeFormat, BarcodeScannerLabels, BarcodeScannerVariant, BarcodeScanResult } from '@umstack/core'

export interface BarcodeScannerProps
  extends AccessibilityProps, Omit<BarcodeScannerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  variant?: BarcodeScannerVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  onScan?: (result: BarcodeScanResult) => void
  className?: string
  ref?: Ref<HTMLDivElement>
}

export function BarcodeScanner({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': ariaDescribedby,
  variant = 'flat',
  radius,
  name,
  onValueChange,
  onScan,
  className,
  ref,
  ...field
}: BarcodeScannerProps) {
  'use no memo'
  const id = `um-bs-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const contextI18n = useI18n()
  const options: BarcodeScannerOptions = { ...field, i18n: field.i18n ?? contextI18n, ariaLabel, ariaLabelledby, ariaDescribedby }
  const [state] = useState(() => new BarcodeScannerState(id, options))
  const [, setVersion] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const changeRef = useRef(onValueChange)
  const scanRef = useRef(onScan)
  const setRootRef = useMergedRef(rootRef, ref)

  state.sync(options)
  const view = state.view

  useEffect(() => {
    changeRef.current = onValueChange
    scanRef.current = onScan
    if (rootRef.current) syncBarcodeScanner(rootRef.current, view, state.stream)
  })
  useEffect(() => {
    if (!rootRef.current) return
    return connectBarcodeScanner(rootRef.current, state, {
      onValueChange: value => changeRef.current?.(value),
      onScan: result => scanRef.current?.(result),
      render: () => setVersion(version => version + 1),
    })
  }, [state])

  return (
    <div
      ref={setRootRef}
      className={cls('barcode-scanner', className)}
      role="group"
      aria-label={view.groupLabel}
      aria-labelledby={view.groupLabelledby}
      data-variant={variant}
      data-radius={radius}
      data-scanning={view.scanning ? 'true' : undefined}
      data-disabled={field.disabled ? 'true' : undefined}
      data-readonly={field.readOnly ? 'true' : undefined}
      data-required={field.required ? 'true' : undefined}
      data-invalid={view.error ? 'true' : undefined}
    >
      {field.label && (
        <label id={`${id}-label`} htmlFor={`${id}-input`} className="barcode-scanner-label">{field.label}</label>
      )}
      <div className="barcode-scanner-row">
        <input
          id={`${id}-input`}
          type="text"
          className="barcode-scanner-input"
          name={name}
          autoComplete="off"
          spellCheck={false}
          placeholder={view.placeholder}
          pattern={view.pattern}
          defaultValue={view.value}
          disabled={field.disabled}
          readOnly={field.readOnly}
          required={view.behavior === 'native' && view.inputRequired}
          aria-required={(view.behavior === 'aria' && view.inputRequired) || undefined}
          aria-label={field.label ? undefined : view.labels.inputLabel}
          aria-describedby={view.describedBy}
          aria-invalid={view.error ? 'true' : undefined}
        />
        <div className="barcode-scanner-actions">
          <button type="button" className="barcode-scanner-button" data-action="scan" hidden={view.scanning || view.busy || !view.canScan} disabled={view.locked}>
            {view.labels.startScan}
          </button>
          <button type="button" className="barcode-scanner-button" data-action="stop" hidden={!view.scanning && !view.busy} disabled={view.locked}>
            {view.labels.stopScan}
          </button>
          <button type="button" className="barcode-scanner-button" data-action="image" hidden={!view.canScan} disabled={view.locked}>
            {view.labels.scanFromImage}
          </button>
          <button type="button" className="barcode-scanner-button" data-action="clear" disabled={view.locked} aria-disabled={view.canClear ? undefined : 'true'}>
            {view.labels.clear}
          </button>
        </div>
      </div>
      <div className="barcode-scanner-viewport" hidden={!view.scanning}>
        <video className="barcode-scanner-video" playsInline muted autoPlay aria-label={view.labels.livePreviewLabel} />
        <div className="barcode-scanner-reticle" aria-hidden="true" />
      </div>
      <input type="file" className="barcode-scanner-file" accept="image/*" tabIndex={-1} aria-hidden="true" disabled={field.disabled} />
      <p id={`${id}-hint`} className="barcode-scanner-hint" hidden={!view.hint}>{view.hint}</p>
      <p id={`${id}-device-error`} className="barcode-scanner-device-error" role="alert" hidden={!view.deviceError}>{view.deviceError}</p>
      {field.description && <p id={`${id}-description`} className="barcode-scanner-description">{field.description}</p>}
      <p id={`${id}-error`} className="barcode-scanner-error" aria-live="polite" hidden={!view.error}>{view.error}</p>
      <p className="barcode-scanner-status" role="status">{view.status}</p>
    </div>
  )
}
