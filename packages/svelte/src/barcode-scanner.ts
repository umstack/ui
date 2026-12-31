import type { HTMLAttributes } from 'svelte/elements'
import type { BarcodeScannerOptions, BarcodeScannerVariant, BarcodeScanResult, Radius } from '@umstack/core'

type FieldOptions = Omit<BarcodeScannerOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'>

export interface BarcodeScannerProps
  extends FieldOptions, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role' | keyof FieldOptions> {
  variant?: BarcodeScannerVariant
  radius?: Radius
  name?: string
  onValueChange?: (value: string) => void
  onScan?: (result: BarcodeScanResult) => void
}

export { default as BarcodeScanner } from './BarcodeScanner.svelte'
export type { BarcodeDetectorFn, BarcodeFormat, BarcodeScannerLabels, BarcodeScannerVariant, BarcodeScanResult } from '@umstack/core'
