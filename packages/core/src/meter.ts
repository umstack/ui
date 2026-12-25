import type { Radius, SemanticColor, Size } from './types.js'

export type MeterStatus = 'optimum' | 'suboptimum' | 'even-less-good'

export interface MeterOptions {
  value: number
  min?: number
  max?: number
  low?: number
  high?: number
  optimum?: number
  label?: string
  valueLabel?: string
  showValueLabel?: boolean
  locale?: string
  formatOptions?: Intl.NumberFormatOptions
  color?: SemanticColor
  size?: Size
  radius?: Radius
  disableAnimation?: boolean
}

export interface MeterView {
  value: number
  min: number
  max: number
  low: number | undefined
  high: number | undefined
  optimum: number | undefined
  percent: number
  status: MeterStatus
  color: SemanticColor
  formattedValue: string
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function regionOf(value: number, low: number, high: number): -1 | 0 | 1 {
  if (value < low) return -1
  if (value > high) return 1
  return 0
}

/**
 * Normalize a scalar range measurement and determine its HTML `<meter>` optimum status,
 * semantic color, percentage fill, and formatted display text.
 */
export function computeMeter(options: MeterOptions): MeterView {
  const min = Number.isFinite(options.min) ? options.min! : 0
  const rawMax = Number.isFinite(options.max) ? options.max! : 100
  const max = rawMax > min ? rawMax : min
  const rawValue = Number.isFinite(options.value) ? options.value : min
  const value = clamp(rawValue, min, max)
  const span = max - min
  const percent = span > 0 ? ((value - min) / span) * 100 : 0

  const low = options.low !== undefined && Number.isFinite(options.low)
    ? clamp(options.low, min, max)
    : undefined
  const high = options.high !== undefined && Number.isFinite(options.high)
    ? clamp(options.high, low ?? min, max)
    : undefined
  const optimum = options.optimum !== undefined && Number.isFinite(options.optimum)
    ? clamp(options.optimum, min, max)
    : undefined

  let status: MeterStatus = 'optimum'
  if (low !== undefined || high !== undefined) {
    const lowBound = low ?? min
    const highBound = high ?? max
    const optPoint = optimum ?? (min + max) / 2
    const valRegion = regionOf(value, lowBound, highBound)
    const optRegion = regionOf(optPoint, lowBound, highBound)
    const distance = Math.abs(valRegion - optRegion)
    status = distance === 0 ? 'optimum' : distance === 1 ? 'suboptimum' : 'even-less-good'
  }

  let color: SemanticColor
  if (options.color) {
    color = options.color
  } else if (low !== undefined || high !== undefined) {
    color = status === 'optimum' ? 'success' : status === 'suboptimum' ? 'warning' : 'danger'
  } else {
    color = 'primary'
  }

  let formattedValue: string
  if (options.valueLabel !== undefined) {
    formattedValue = options.valueLabel
  } else if (options.formatOptions) {
    try {
      formattedValue = new Intl.NumberFormat(options.locale, options.formatOptions).format(value)
    } catch {
      formattedValue = new Intl.NumberFormat('en', options.formatOptions).format(value)
    }
  } else if (min === 0 && max === 100) {
    try {
      formattedValue = new Intl.NumberFormat(options.locale, { style: 'percent' }).format(percent / 100)
    } catch {
      formattedValue = `${Math.round(percent)}%`
    }
  } else {
    try {
      formattedValue = new Intl.NumberFormat(options.locale).format(value)
    } catch {
      formattedValue = String(value)
    }
  }

  return { value, min, max, low, high, optimum, percent, status, color, formattedValue }
}
