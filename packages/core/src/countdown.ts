import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, pageLocale } from './i18n/labels.js'
import { createNumberFormat } from './number-format.js'
import type { SemanticColor, Size } from './types.js'
import { initialRelativeTime, parseTimestamp, type TimestampInput } from './relative-time.js'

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

/** Every string the component adds. Unit names follow `locale` by themselves; replace them only for other wording. */
export interface CountdownLabels {
  days?: string | ((count: number) => string)
  hours?: string | ((count: number) => string)
  minutes?: string | ((count: number) => string)
  seconds?: string | ((count: number) => string)
  /** Shown at the end. */
  completed?: string
  /** Read by screen readers once, at the end. Defaults to the shown text after `ariaLabel`. */
  completedAnnouncement?: string
  invalid?: string
  /** What the countdown is for. Read before the remaining time. */
  ariaLabel?: string
}

export interface CountdownOptions {
  target: TimestampInput
  now?: TimestampInput
  /** Language of numbers and units. Defaults to `en-US` on both server and client, so hydration matches. */
  locale?: string
  variant?: CountdownVariant
  size?: Size
  color?: SemanticColor
  showDays?: boolean | 'auto'
  showSeconds?: boolean
  padZero?: boolean
  /** Freezes the shown time. The deadline does not move, so the countdown jumps ahead when it continues. */
  paused?: boolean
  urgentThresholdMs?: number
  labels?: CountdownLabels
  onTick?: (parts: CountdownParts) => void
  /** Called once for each deadline, also when it had already passed on mount. */
  onComplete?: () => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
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

function unitFormat(unit: CountdownUnit, locale: string | undefined, unitDisplay: 'long' | 'narrow') {
  return createNumberFormat(locale, { style: 'unit', unit: unit.slice(0, -1), unitDisplay })
}

/** Resolve the unit name for a count. Without a label, `Intl` supplies it with the plural form of the language. */
export function resolveCountdownUnitLabel(
  unit: CountdownUnit,
  count: number,
  options: { locale?: string; compact?: boolean; labels?: CountdownLabels } = {},
): string {
  const custom = options.labels?.[unit]
  if (typeof custom === 'function') return custom(count)
  if (typeof custom === 'string') return custom
  return unitFormat(unit, options.locale, options.compact ? 'narrow' : 'long')
    .formatToParts(count)
    .filter(part => part.type === 'unit')
    .map(part => part.value)
    .join('')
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
  return { ...splitSeconds(Math.ceil(diffMs / 1000)), totalMs: diffMs, completed: false, invalid: false }
}

function splitSeconds(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds }
}

/** Format remaining countdown parts as an ISO 8601 duration for <time datetime="...">. */
export function formatCountdownDuration(parts: CountdownParts): string {
  if (parts.invalid) return ''
  if (parts.completed) return 'PT0S'
  const datePart = parts.days > 0 ? `${parts.days}D` : ''
  return `P${datePart}T${parts.hours}H${parts.minutes}M${parts.seconds}S`
}

function withName(labels: CountdownLabels | undefined, text: string): string {
  return labels?.ariaLabel ? `${labels.ariaLabel}: ${text}` : text
}

/** Build the complete countdown view model (segments, display text, ARIA label, urgency, next tick). */
export function formatCountdown(options: CountdownOptions): CountdownView {
  const parts = computeCountdown(options.target, options.now)
  const { labels } = options
  const locale = pageLocale(options.locale, options.i18n)

  if (parts.invalid || parts.completed) {
    const { t } = options.i18n ?? englishI18n
    const text = parts.invalid
      ? labels?.invalid ?? t('countdown.invalid', 'Invalid deadline')
      : labels?.completed ?? t('countdown.completed', 'Time is up')
    return {
      parts,
      segments: [],
      isoDuration: formatCountdownDuration(parts),
      text,
      ariaLabel: withName(labels, text),
      urgent: false,
      nextTickMs: null,
    }
  }

  const showSeconds = options.showSeconds !== false
  const stepMs = showSeconds ? 1000 : 60_000
  // Without seconds, a started minute counts as a whole one, so nothing shows 00:00 before the end.
  const shown = showSeconds ? parts : { ...parts, ...splitSeconds(Math.ceil(parts.totalMs / stepMs) * 60) }
  const segments = buildSegments(options, shown, (value, pad) =>
    createNumberFormat(locale, { minimumIntegerDigits: pad ? 2 : 1, useGrouping: false }).format(value))
  const spoken = segments.map(({ unit, value }) => labels?.[unit] === undefined
    ? unitFormat(unit, locale, 'long').format(value)
    : `${createNumberFormat(locale, { useGrouping: false }).format(value)} ${resolveCountdownUnitLabel(unit, value, { locale, labels })}`)

  const threshold = options.urgentThresholdMs
  const urgent = threshold !== undefined && parts.totalMs <= threshold
  const untilStep = ((parts.totalMs - 1) % stepMs) + 1
  const untilUrgent = threshold !== undefined && !urgent ? parts.totalMs - threshold : Infinity

  return {
    parts,
    segments,
    isoDuration: formatCountdownDuration(shown),
    text: segmentText(options, segments),
    ariaLabel: withName(labels, spoken.join(', ')),
    urgent,
    nextTickMs: Math.max(1, Math.ceil(Math.min(untilStep, untilUrgent))),
  }
}

function buildSegments(
  options: CountdownOptions,
  parts: Pick<CountdownParts, CountdownUnit>,
  format: (value: number, pad: boolean) => string,
): CountdownSegment[] {
  const padded = options.padZero !== false
  const includeDays = options.showDays === true || (options.showDays !== false && parts.days > 0)
  const units: Array<[unit: CountdownUnit, value: number, pad: boolean]> = [
    ['hours', includeDays ? parts.hours : parts.days * 24 + parts.hours, padded],
    ['minutes', parts.minutes, padded],
  ]
  if (includeDays) units.unshift(['days', parts.days, false])
  if (options.showSeconds !== false) units.push(['seconds', parts.seconds, padded])
  return units.map(([unit, value, pad]) => ({
    unit,
    value,
    formatted: format(value, pad),
    label: resolveCountdownUnitLabel(unit, value, {
      locale: pageLocale(options.locale, options.i18n), compact: options.variant === 'compact', labels: options.labels,
    }),
  }))
}

function segmentText(options: CountdownOptions, segments: readonly CountdownSegment[]): string {
  return options.variant === 'compact'
    ? segments.map(segment => `${segment.formatted}${segment.label}`).join(' ')
    : segments.map(segment => segment.formatted).join(':')
}

/**
 * What the server and the first browser render show. Their clocks differ, so without `now` the numbers are dashes and
 * the accessible name is the deadline itself. The controller replaces it as soon as it connects.
 */
export function initialCountdown(options: CountdownOptions): CountdownView {
  const target = parseTimestamp(options.target)
  if (options.now !== undefined || !target) return formatCountdown(options)
  const segments = buildSegments(options, { days: 0, hours: 0, minutes: 0, seconds: 0 }, (_, pad) => pad ? '--' : '-')
  return {
    parts: { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, completed: false, invalid: false },
    segments,
    isoDuration: '',
    text: segmentText(options, segments),
    ariaLabel: withName(options.labels, initialRelativeTime(target, { locale: options.locale, i18n: options.i18n }).exact),
    urgent: false,
    nextTickMs: null,
  }
}

export interface CountdownControllerCallbacks {
  getOptions: () => CountdownOptions
  /** `announcement` goes into a polite live region. It stays empty until a running countdown ends. */
  onUpdate: (view: CountdownView, announcement: string) => void
}

/**
 * Wall-clock countdown scheduler that stays accurate after device sleep or hidden tabs
 * and notifies `onComplete` at most once per deadline. Keep one instance for the life of the
 * component: it remembers the deadline that was already reported.
 */
export class CountdownController {
  private timer: ReturnType<typeof setTimeout> | undefined
  private connected = false
  private target: number | undefined
  private reported = false
  private ran = false
  private announcement = ''
  private pausedAt: number | undefined
  private readonly callbacks: CountdownControllerCallbacks

  constructor(callbacks: CountdownControllerCallbacks) {
    this.callbacks = callbacks
  }

  private readonly onVisibilityChange = () => {
    const { paused, now } = this.callbacks.getOptions()
    if (document.visibilityState === 'visible' && !paused && now === undefined) this.sync(true)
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
    const target = parseTimestamp(options.target)?.getTime()
    if (target !== this.target) {
      this.target = target
      this.reported = false
      this.ran = false
      this.announcement = ''
      this.pausedAt = undefined
    }
    this.pausedAt = options.paused ? this.pausedAt ?? Date.now() : undefined

    const view = formatCountdown(this.pausedAt !== undefined && options.now === undefined ? { ...options, now: this.pausedAt } : options)
    const { completed, invalid } = view.parts
    const finished = completed && !this.reported
    if (finished) {
      this.reported = true
      // A deadline that had passed before the page opened is plain content, not news.
      if (this.ran) this.announcement = options.labels?.completedAnnouncement ?? view.ariaLabel
    } else if (!completed && !invalid) {
      this.ran = true
    }
    this.callbacks.onUpdate(view, this.announcement)

    if (this.connected && !options.paused && options.now === undefined && view.nextTickMs !== null) {
      this.timer = setTimeout(() => this.sync(true), view.nextTickMs)
    }
    // Last, because the application may unmount the component or submit a form here.
    if (fromTick && !invalid) options.onTick?.(view.parts)
    if (finished) options.onComplete?.()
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
