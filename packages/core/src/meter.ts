import { createNumberFormat } from './number-format.js'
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
  /** Defaults to `en-US` on both server and client, so hydration matches. */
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

/** The three zones of the native `<meter>`. A boundary belongs to the zone on the better side, as in browsers. */
function statusOf(value: number, low: number, high: number, optimum: number): MeterStatus {
  if (optimum < low) return value <= low ? 'optimum' : value <= high ? 'suboptimum' : 'even-less-good'
  if (optimum > high) return value >= high ? 'optimum' : value >= low ? 'suboptimum' : 'even-less-good'
  return value >= low && value <= high ? 'optimum' : 'suboptimum'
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
    status = statusOf(value, low ?? min, high ?? max, optimum ?? (min + max) / 2)
  }

  let color: SemanticColor
  if (options.color) {
    color = options.color
  } else if (low !== undefined || high !== undefined) {
    color = status === 'optimum' ? 'success' : status === 'suboptimum' ? 'warning' : 'danger'
  } else {
    color = 'primary'
  }

  const isPercent = !options.formatOptions && min === 0 && max === 100
  const formattedValue = options.valueLabel
    ?? createNumberFormat(options.locale, isPercent ? { style: 'percent' } : options.formatOptions).format(isPercent ? percent / 100 : value)

  return { value, min, max, low, high, optimum, percent, status, color, formattedValue }
}
