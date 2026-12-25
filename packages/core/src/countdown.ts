import type { SemanticColor, Size } from './types.js'
import { parseTimestamp, type TimestampInput } from './relative-time.js'

export type CountdownVariant = 'default' | 'compact' | 'cards'
export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds'

export interface CountdownParts {
  totalMs: number
  days: number
  hours: number
  minutes: number
  seconds: number
  completed: boolean
  invalid: boolean
}

export interface CountdownSegment {
  unit: CountdownUnit
  value: number
  formatted: string
  label: string
}

export interface CountdownLabels {
  days?: string | ((count: number) => string)
  hours?: string | ((count: number) => string)
  minutes?: string | ((count: number) => string)
  seconds?: string | ((count: number) => string)
  completed?: string
  completedAnnouncement?: string
  invalid?: string
  ariaLabel?: string
}

export interface CountdownOptions {
  target: TimestampInput
  now?: TimestampInput
  locale?: string
  variant?: CountdownVariant
  size?: Size
  color?: SemanticColor
  showDays?: boolean | 'auto'
  showSeconds?: boolean
  padZero?: boolean
  paused?: boolean
  urgentThresholdMs?: number
  labels?: CountdownLabels
  onTick?: (parts: CountdownParts) => void
  onComplete?: () => void
}

export interface CountdownView {
  parts: CountdownParts
  segments: CountdownSegment[]
  isoDuration: string
  text: string
  ariaLabel: string
  urgent: boolean
  nextTickMs: number | null
}

const DEFAULT_ENGLISH_UNITS: Record<CountdownUnit, { one: string; other: string }> = {
  days: { one: 'day', other: 'days' },
  hours: { one: 'hour', other: 'hours' },
  minutes: { one: 'minute', other: 'minutes' },
  seconds: { one: 'second', other: 'seconds' },
}

const COMPACT_UNITS: Record<CountdownUnit, string> = {
  days: 'd',
  hours: 'h',
  minutes: 'm',
  seconds: 's',
}

function pluralCategory(count: number, locale: string | undefined): Intl.LDMLPluralRule {
  try {
    return new Intl.PluralRules(locale).select(count)
  } catch {
    return new Intl.PluralRules('en').select(count)
  }
}

function formatNumber(value: number, padZero: boolean, locale: string | undefined): string {
  try {
    return new Intl.NumberFormat(locale, {
      minimumIntegerDigits: padZero ? 2 : 1,
      useGrouping: false,
    }).format(value)
  } catch {
    const raw = String(value)
    return padZero ? raw.padStart(2, '0') : raw
  }
}

/** Resolve the unit label using custom labels or Intl.PluralRules directly. */
export function resolveCountdownUnitLabel(
  unit: CountdownUnit,
  count: number,
  options: { locale?: string; compact?: boolean; labels?: CountdownLabels } = {},
): string {
  const custom = options.labels?.[unit]
  if (typeof custom === 'function') return custom(count)
  if (typeof custom === 'string') return custom
  if (options.compact) return COMPACT_UNITS[unit]
  const rule = pluralCategory(count, options.locale)
  const forms = DEFAULT_ENGLISH_UNITS[unit]
  return rule === 'one' ? forms.one : forms.other
}

/** Compute remaining days, hours, minutes, and seconds relative to `now` (wall-clock safe after sleep). */
export function computeCountdown(
  target: TimestampInput | null | undefined,
  now?: TimestampInput,
): CountdownParts {
  const targetDate = parseTimestamp(target)
  if (!targetDate) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, completed: false, invalid: true }
  }
  const refDate = now !== undefined ? parseTimestamp(now) : new Date()
  if (!refDate) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, completed: false, invalid: true }
  }
  const diffMs = targetDate.getTime() - refDate.getTime()
  if (diffMs <= 0) {
    return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, completed: true, invalid: false }
  }
  const totalSeconds = Math.ceil(diffMs / 1000)
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { totalMs: diffMs, days, hours, minutes, seconds, completed: false, invalid: false }
}

/** Format remaining countdown parts as an ISO 8601 duration for <time datetime="...">. */
export function formatCountdownDuration(parts: CountdownParts): string {
  if (parts.invalid) return ''
  if (parts.completed) return 'PT0S'
  const datePart = parts.days > 0 ? `${parts.days}D` : ''
  return `P${datePart}T${parts.hours}H${parts.minutes}M${parts.seconds}S`
}

/** Build the complete countdown view model (segments, display text, ARIA label, urgency, next tick). */
export function formatCountdown(options: CountdownOptions): CountdownView {
  const parts = computeCountdown(options.target, options.now)
  const labels = options.labels
  const padZero = options.padZero !== false
  const showSeconds = options.showSeconds !== false
  const compact = options.variant === 'compact'

  if (parts.invalid) {
    const invalidText = labels?.invalid ?? 'Invalid deadline'
    return {
      parts,
      segments: [],
      isoDuration: '',
      text: invalidText,
      ariaLabel: labels?.ariaLabel ? `${labels.ariaLabel}: ${invalidText}` : invalidText,
      urgent: false,
      nextTickMs: null,
    }
  }

  if (parts.completed) {
    const completedText = labels?.completed ?? 'Time is up'
    return {
      parts,
      segments: [],
      isoDuration: 'PT0S',
      text: completedText,
      ariaLabel: labels?.ariaLabel ? `${labels.ariaLabel}: ${completedText}` : completedText,
      urgent: false,
      nextTickMs: null,
    }
  }

  const includeDays = options.showDays === true || (options.showDays !== false && parts.days > 0)
  const displayHours = includeDays ? parts.hours : parts.days * 24 + parts.hours
  const rawUnits: Array<{ unit: CountdownUnit; value: number; pad: boolean }> = []
  if (includeDays) rawUnits.push({ unit: 'days', value: parts.days, pad: false })
  rawUnits.push({ unit: 'hours', value: displayHours, pad: padZero })
  rawUnits.push({ unit: 'minutes', value: parts.minutes, pad: padZero })
  if (showSeconds) rawUnits.push({ unit: 'seconds', value: parts.seconds, pad: padZero })

  const segments: CountdownSegment[] = rawUnits.map(({ unit, value, pad }) => ({
    unit,
    value,
    formatted: formatNumber(value, pad, options.locale),
    label: resolveCountdownUnitLabel(unit, value, { locale: options.locale, compact, labels }),
  }))

  const spokenSegments = rawUnits.map(({ unit, value }) =>
    `${value} ${resolveCountdownUnitLabel(unit, value, { locale: options.locale, compact: false, labels })}`)

  const text = compact
    ? segments.map(segment => `${segment.formatted}${segment.label}`).join(' ')
    : segments.map(segment => segment.formatted).join(':')

  const spoken = spokenSegments.join(', ')
  const ariaLabel = labels?.ariaLabel ? `${labels.ariaLabel}: ${spoken}` : spoken
  const urgent = options.urgentThresholdMs !== undefined && parts.totalMs > 0 && parts.totalMs <= options.urgentThresholdMs

  const stepMs = showSeconds ? 1000 : 60_000
  const remainder = ((parts.totalMs - 1) % stepMs) + 1
  const nextTickMs = Math.max(50, remainder)

  return {
    parts,
    segments,
    isoDuration: formatCountdownDuration(parts),
    text,
    ariaLabel,
    urgent,
    nextTickMs,
  }
}

export interface CountdownControllerCallbacks {
  getOptions: () => CountdownOptions
  onUpdate: (view: CountdownView, announcedCompletion: boolean) => void
}

/**
 * Wall-clock countdown scheduler that stays accurate after device sleep or hidden tabs
 * and notifies `onComplete` at most once per deadline.
 */
export class CountdownController {
  private timer: ReturnType<typeof setTimeout> | undefined
  private connected = false
  private completedForTarget: string | null = null
  private readonly callbacks: CountdownControllerCallbacks

  constructor(callbacks: CountdownControllerCallbacks) {
    this.callbacks = callbacks
  }

  private readonly onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      this.sync(true)
    }
  }

  connect(): CountdownView {
    if (!this.connected) {
      this.connected = true
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.onVisibilityChange)
      }
    }
    return this.sync(false)
  }

  sync(fromTick = false): CountdownView {
    this.clearTimer()
    const options = this.callbacks.getOptions()
    const targetDate = parseTimestamp(options.target)
    const targetKey = targetDate ? String(targetDate.getTime()) : null
    if (targetKey !== this.completedForTarget && targetKey !== null) {
      this.completedForTarget = null
    }

    const view = formatCountdown(options)
    let announcedCompletion = false
    if (fromTick && !view.parts.invalid) {
      options.onTick?.(view.parts)
    }
    if (view.parts.completed && targetKey !== null && this.completedForTarget !== targetKey) {
      this.completedForTarget = targetKey
      announcedCompletion = true
      options.onComplete?.()
    }
    this.callbacks.onUpdate(view, announcedCompletion)

    const shouldTick = this.connected
      && !options.paused
      && options.now === undefined
      && !view.parts.invalid
      && !view.parts.completed
      && view.nextTickMs !== null

    if (shouldTick && view.nextTickMs !== null) {
      this.timer = setTimeout(() => this.sync(true), view.nextTickMs)
    }
    return view
  }

  disconnect() {
    this.connected = false
    this.clearTimer()
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange)
    }
  }

  private clearTimer() {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }
}
