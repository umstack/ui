import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { CalendarDate, DateFormatter, startOfWeek } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { mergeAriaIds } from './a11y.js'
import { dateLocale, isoWeekdayIndex } from './date.js'
import { formatDurationText } from './duration.js'
import { connectFieldLifecycle, redirectProxyFocus, setFieldError } from './field-lifecycle.js'
import type { ValidationBehavior } from './types.js'

export const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type WeekdayKey = typeof WEEKDAY_KEYS[number]

export interface WorkingHoursShift {
  /** 24-hour wall time `HH:MM` (`00:00`..`23:59`). */
  start: string
  /**
   * 24-hour wall time `HH:MM`. `00:00` and `24:00` are the midnight that ends the day, so `00:00`–`00:00` is the
   * whole day. Any other end before the start is on the next day.
   */
  end: string
}

export interface WorkingHoursDay {
  closed: boolean
  shifts: WorkingHoursShift[]
}

export type WorkingHoursSchedule = Record<WeekdayKey, WorkingHoursDay>

export interface WorkingHoursIssue {
  day: WeekdayKey
  shiftIndex: number
  /** The times to correct. */
  edges: ('start' | 'end')[]
  kind: 'invalid' | 'empty' | 'overnight-disallowed' | 'overlap' | 'overnight-overlap'
  otherDay?: WeekdayKey
  message: string
}

/** Every string the working-hours editor adds. Replace them to translate the control. */
export interface WorkingHoursLabels {
  field: string
  closed: string
  open: string
  startTime: string
  endTime: string
  addBreak: string
  removeShift: string
  copy: string
  copyHeading: string
  copyAll: string
  copyWeekdays: string
  copyWeekend: string
  copyApply: string
  copyCancel: string
  overnightBadge: string
  breakBadge: string
  hoursUnit: string
  minutesUnit: string
  required: string
  invalidTime: string
  emptyShift: string
  overnightDisallowed: string
  overlap: string
  overnightOverlap: string
  copiedStatus: string
}

export interface WorkingHoursOptions {
  /** Controlled 7-day schedule. */
  value?: WorkingHoursSchedule
  defaultValue?: WorkingHoursSchedule
  locale?: string
  firstDayOfWeek?: DayOfWeek
  /** Allow shifts where end time is earlier than start time (past midnight). Default `true`. */
  allowOvernight?: boolean
  /** Maximum shifts per day (default `6`). */
  maxShiftsPerDay?: number
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<WorkingHoursLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export interface WorkingHoursShiftView {
  index: number
  start: string
  end: string
  overnight: boolean
  overnightBadge: string
  breakAfter: string
  error: string
  startInvalid: boolean
  endInvalid: boolean
  canRemove: boolean
  startLabel: string
  endLabel: string
  removeLabel: string
}

export interface WorkingHoursCopyTarget {
  day: WeekdayKey
  label: string
  shortLabel: string
  checked: boolean
}

export interface WorkingHoursDayView {
  day: WeekdayKey
  label: string
  shortLabel: string
  closed: boolean
  closedLabel: string
  shifts: WorkingHoursShiftView[]
  error: string
  /** Id for the element with `error`. The invalid times point to it. */
  errorId: string
  canAddBreak: boolean
  addBreakLabel: string
  copyLabel: string
  copyOpen: boolean
  copyHeading: string
  copyTargets: WorkingHoursCopyTarget[]
}

export interface WorkingHoursView {
  schedule: WorkingHoursSchedule
  serialized: string
  days: WorkingHoursDayView[]
  issues: WorkingHoursIssue[]
  groupLabel: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
  copyAllLabel: string
  copyWeekdaysLabel: string
  copyWeekendLabel: string
  copyApplyLabel: string
  copyCancelLabel: string
  /** Visible texts of the switch and the two buttons of a day. */
  closedText: string
  addBreakText: string
  copyText: string
}

export interface WorkingHoursBinding {
  onValueChange(value: WorkingHoursSchedule): void
  render(): void
}

const workingHoursLabels = /* @__PURE__ */ labelTable<WorkingHoursLabels>(({ t }) => ({
  field: t('workingHours.field', 'Working hours'),
  closed: t('workingHours.closed', 'Closed'),
  open: t('workingHours.open', 'Open'),
  startTime: t('workingHours.startTime', 'Start time'),
  endTime: t('workingHours.endTime', 'End time'),
  addBreak: t('workingHours.addBreak', 'Add break'),
  removeShift: t('workingHours.removeShift', 'Remove shift'),
  copy: t('workingHours.copy', 'Copy to other days'),
  copyHeading: t('workingHours.copyHeading', 'Copy {day} hours to'),
  copyAll: t('workingHours.copyAll', 'All days'),
  copyWeekdays: t('workingHours.copyWeekdays', 'Weekdays'),
  copyWeekend: t('workingHours.copyWeekend', 'Weekend'),
  copyApply: t('workingHours.copyApply', 'Apply'),
  copyCancel: t('workingHours.copyCancel', 'Cancel'),
  overnightBadge: t('workingHours.overnightBadge', 'Next day'),
  breakBadge: t('workingHours.breakBadge', 'Break {start}–{end} ({duration})'),
  hoursUnit: t('workingHours.hoursUnit', 'h'),
  minutesUnit: t('workingHours.minutesUnit', 'm'),
  required: t('workingHours.required', 'Set working hours for at least one day.'),
  invalidTime: t('workingHours.invalidTime', 'Enter valid start and end times.'),
  emptyShift: t('workingHours.emptyShift', 'End time must differ from start time.'),
  overnightDisallowed: t('workingHours.overnightDisallowed', 'End time must be after start time.'),
  overlap: t('workingHours.overlap', 'Shifts overlap on {day}.'),
  overnightOverlap: t('workingHours.overnightOverlap', 'Overnight shift from {from} overlaps {day}.'),
  copiedStatus: t('workingHours.copiedStatus', 'Copied {day} hours to {targets}.'),
}))

const WEEK_MINUTES = 7 * 1440
const WEEKDAY_INDEX: Record<WeekdayKey, number> = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 }
// Fixed reference week starting Monday 2026-01-05 (formatted in UTC so local time zone never shifts weekdays).
let cachedReferenceMonday: CalendarDate | undefined
const referenceMonday = () => (cachedReferenceMonday ??= new CalendarDate(2026, 1, 5))

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token)
}

/** Parses a 24-hour wall time (`HH:MM` or `24:00`) into minutes from midnight (`0..1440`). */
export function parseWallTime(value?: string | null): number | undefined {
  if (!value) return
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim())
  if (!match) return
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours === 24 && minutes === 0) return 1440
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return
  return hours * 60 + minutes
}

/** Formats minutes from midnight (`0..1439`) as `HH:MM`. */
export function formatWallTime(minutes: number): string {
  const wrapped = ((Math.trunc(minutes) % 1440) + 1440) % 1440
  const hours = Math.floor(wrapped / 60)
  const mins = wrapped % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

/** Returns a fresh Mon–Fri 09:00–18:00, Sat–Sun closed schedule. */
export function defaultWorkingHours(): WorkingHoursSchedule {
  return {
    mon: { closed: false, shifts: [{ start: '09:00', end: '18:00' }] },
    tue: { closed: false, shifts: [{ start: '09:00', end: '18:00' }] },
    wed: { closed: false, shifts: [{ start: '09:00', end: '18:00' }] },
    thu: { closed: false, shifts: [{ start: '09:00', end: '18:00' }] },
    fri: { closed: false, shifts: [{ start: '09:00', end: '18:00' }] },
    sat: { closed: true, shifts: [] },
    sun: { closed: true, shifts: [] },
  }
}

export function cloneWorkingHours(schedule: WorkingHoursSchedule): WorkingHoursSchedule {
  const out = {} as WorkingHoursSchedule
  for (const day of WEEKDAY_KEYS) {
    const entry = schedule[day]
    out[day] = {
      closed: !!entry?.closed,
      shifts: (entry?.shifts ?? []).map(shift => ({ start: shift.start ?? '', end: shift.end ?? '' })),
    }
  }
  return out
}

/** Some servers write wall times with seconds. `09:00:00` is the same time as `09:00`. */
const readTime = (value: unknown) => String(value ?? '').replace(/^(\d{2}:\d{2}):00(?:\.0+)?$/, '$1')

/**
 * Completes a stored schedule. A day that is missing, or open without any shift, has no working hours, so it is
 * closed. Without a schedule at all the result is `defaultWorkingHours()`.
 */
export function normalizeWorkingHours(input?: Partial<WorkingHoursSchedule> | null): WorkingHoursSchedule {
  if (!input) return defaultWorkingHours()
  const out = {} as WorkingHoursSchedule
  for (const day of WEEKDAY_KEYS) {
    const entry = input[day]
    const shifts = Array.isArray(entry?.shifts)
      ? entry.shifts.map(shift => ({ start: readTime(shift?.start), end: readTime(shift?.end) }))
      : []
    out[day] = { closed: !!entry?.closed || shifts.length === 0, shifts }
  }
  return out
}

/** Reads a stored schedule. Returns `undefined` for text that is not JSON with at least one weekday in it. */
export function parseWorkingHoursJson(raw?: string | null): WorkingHoursSchedule | undefined {
  if (!raw) return
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || !WEEKDAY_KEYS.some(day => Object.hasOwn(parsed, day))) return
    return normalizeWorkingHours(parsed as Partial<WorkingHoursSchedule>)
  } catch { return }
}

/** Copies one day's open/closed state and shifts to the requested target days. */
export function copyWorkingHoursDay(
  schedule: WorkingHoursSchedule,
  fromDay: WeekdayKey,
  targetDays: readonly WeekdayKey[],
): WorkingHoursSchedule {
  const next = cloneWorkingHours(schedule)
  const source = schedule[fromDay]
  for (const target of targetDays) {
    if (target === fromDay || typeof WEEKDAY_INDEX[target] !== 'number') continue
    next[target] = {
      closed: source.closed,
      shifts: source.shifts.map(shift => ({ ...shift })),
    }
  }
  return next
}

/** Whether a shift crosses midnight into the following day. */
export function isOvernightShift(shift: WorkingHoursShift): boolean {
  const start = parseWallTime(shift.start)
  const end = parseWallTime(shift.end)
  if (start === undefined || end === undefined) return false
  return end > 0 && end < start
}

/** Computes weekday display order (`mon`..`sun` rotated) for a locale and optional first weekday. */
export function orderedWeekdays(locale?: string, firstDayOfWeek?: DayOfWeek): WeekdayKey[] {
  const first = startOfWeek(referenceMonday(), dateLocale(locale), firstDayOfWeek)
  const offset = isoWeekdayIndex(first)
  return Array.from({ length: 7 }, (_, index) => WEEKDAY_KEYS[(offset + index) % 7]!)
}

function weekdayNames(locale: string): Record<WeekdayKey, { long: string; short: string }> {
  const longFmt = new DateFormatter(locale, { weekday: 'long', calendar: 'gregory', timeZone: 'UTC' })
  const shortFmt = new DateFormatter(locale, { weekday: 'short', calendar: 'gregory', timeZone: 'UTC' })
  const names = {} as Record<WeekdayKey, { long: string; short: string }>
  const monday = referenceMonday()
  for (let i = 0; i < 7; i++) {
    const utc = monday.add({ days: i }).toDate('UTC')
    names[WEEKDAY_KEYS[i]!] = { long: longFmt.format(utc), short: shortFmt.format(utc) }
  }
  return names
}

interface IntervalSegment {
  day: WeekdayKey
  shiftIndex: number
  start: number
  end: number
  isSpill: boolean
}

/** Validates all 7 days for invalid times, empty shifts, overnight rules, same-day overlaps, and overnight cross-day overlaps. */
export function validateWorkingHours(
  schedule: WorkingHoursSchedule,
  options: { allowOvernight?: boolean; locale?: string; labels?: Partial<WorkingHoursLabels>; i18n?: I18nContextValue } = {},
): WorkingHoursIssue[] {
  const allowOvernight = options.allowOvernight !== false
  const labels = workingHoursLabels(options.labels, options.i18n)
  const names = weekdayNames(dateLocale(options.locale ?? options.i18n?.locale))
  const issues: WorkingHoursIssue[] = []
  const segments: IntervalSegment[] = []

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    const day = WEEKDAY_KEYS[dayIndex]!
    const entry = schedule[day]
    if (entry.closed) continue
    if (entry.shifts.length === 0) {
      issues.push({ day, shiftIndex: 0, edges: ['start', 'end'], kind: 'invalid', message: labels.invalidTime })
      continue
    }
    for (let shiftIndex = 0; shiftIndex < entry.shifts.length; shiftIndex++) {
      const shift = entry.shifts[shiftIndex]!
      const start = parseWallTime(shift.start)
      const end = parseWallTime(shift.end)
      const badStart = start === undefined || start === 1440
      if (badStart || end === undefined) {
        const edges = [...(badStart ? ['start' as const] : []), ...(end === undefined ? ['end' as const] : [])]
        issues.push({ day, shiftIndex, edges, kind: 'invalid', message: labels.invalidTime })
        continue
      }
      if (start === end && end !== 0) {
        issues.push({ day, shiftIndex, edges: ['start', 'end'], kind: 'empty', message: labels.emptyShift })
        continue
      }
      // `22:00` to `00:00` ends at midnight of the same day without spilling into tomorrow.
      const effectiveEnd = end === 0 ? 1440 : end
      const overnight = effectiveEnd < start
      if (overnight && !allowOvernight) {
        issues.push({ day, shiftIndex, edges: ['end'], kind: 'overnight-disallowed', message: labels.overnightDisallowed })
        continue
      }
      const absStart = dayIndex * 1440 + start
      const absEnd = dayIndex * 1440 + (overnight ? 1440 + effectiveEnd : effectiveEnd)
      if (absEnd <= WEEK_MINUTES) {
        segments.push({ day, shiftIndex, start: absStart, end: absEnd, isSpill: false })
      } else {
        // Sunday overnight wraps into Monday morning on the weekly cycle.
        segments.push({ day, shiftIndex, start: absStart, end: WEEK_MINUTES, isSpill: false })
        segments.push({ day, shiftIndex, start: 0, end: absEnd - WEEK_MINUTES, isSpill: true })
      }
    }
  }

  const reported = new Set<string>()
  const pushIssue = (issue: WorkingHoursIssue) => {
    const key = `${issue.day}:${issue.shiftIndex}:${issue.kind}:${issue.otherDay ?? ''}`
    if (!reported.has(key)) {
      reported.add(key)
      issues.push(issue)
    }
  }

  for (let i = 0; i < segments.length; i++) {
    const a = segments[i]!
    for (let j = i + 1; j < segments.length; j++) {
      const b = segments[j]!
      if (a.day === b.day && a.shiftIndex === b.shiftIndex) continue
      if (a.start < b.end && b.start < a.end) {
        if (a.day === b.day) {
          const message = fill(labels.overlap, { day: names[a.day].long })
          pushIssue({ day: a.day, shiftIndex: a.shiftIndex, edges: ['start', 'end'], kind: 'overlap', message })
          pushIssue({ day: b.day, shiftIndex: b.shiftIndex, edges: ['start', 'end'], kind: 'overlap', message })
        } else {
          // Determine which segment is the overnight one spilling into the other day.
          const aDayIdx = WEEKDAY_INDEX[a.day]
          const bDayIdx = WEEKDAY_INDEX[b.day]
          const aSpillsIntoB = (aDayIdx + 1) % 7 === bDayIdx
          const from = aSpillsIntoB ? a : b
          const into = aSpillsIntoB ? b : a
          const message = fill(labels.overnightOverlap, { from: names[from.day].long, day: names[into.day].long })
          pushIssue({ day: from.day, shiftIndex: from.shiftIndex, edges: ['end'], kind: 'overnight-overlap', otherDay: into.day, message })
          pushIssue({ day: into.day, shiftIndex: into.shiftIndex, edges: ['start'], kind: 'overnight-overlap', otherDay: from.day, message })
        }
      }
    }
  }

  return issues
}

/** Seven-day working-hours editor state shared by every adapter. */
export class WorkingHoursState {
  noValidate = false
  private readonly id: string
  private options: WorkingHoursOptions
  private internalSchedule: WorkingHoursSchedule
  private copySource: WeekdayKey | undefined
  private copyTargets = new Set<WeekdayKey>()
  private touched = false
  /** The shift being typed now. A time is empty between two digits, so its message waits until focus leaves. */
  private typing: string | undefined
  private status = ''

  constructor(id: string, options: WorkingHoursOptions = {}) {
    this.id = id
    this.options = options
    this.internalSchedule = normalizeWorkingHours(options.defaultValue)
  }

  private get locked() { return !!(this.options.disabled || this.options.readOnly) }
  private get labels(): WorkingHoursLabels { return workingHoursLabels(this.options.labels, this.options.i18n) }
  private get maxShifts(): number { return Math.max(1, this.options.maxShiftsPerDay ?? 6) }
  get locale() { return dateLocale(this.options.locale ?? this.options.i18n?.locale) }
  get schedule(): WorkingHoursSchedule {
    return this.options.value !== undefined ? normalizeWorkingHours(this.options.value) : this.internalSchedule
  }

  sync(options: WorkingHoursOptions): void {
    this.options = options
  }

  setValue(schedule: WorkingHoursSchedule): void {
    this.internalSchedule = normalizeWorkingHours(schedule)
    this.copySource = undefined
    this.copyTargets.clear()
  }

  toggleClosed(day: WeekdayKey, closed?: boolean): WorkingHoursSchedule | undefined {
    if (this.locked) return
    const next = cloneWorkingHours(this.schedule)
    const entry = next[day]
    const targetClosed = closed ?? !entry.closed
    if (entry.closed === targetClosed) return
    entry.closed = targetClosed
    if (!targetClosed && entry.shifts.length === 0) {
      entry.shifts = [{ start: '09:00', end: '18:00' }]
    }
    return this.commit(next)
  }

  setShiftTime(day: WeekdayKey, index: number, edge: 'start' | 'end', value: string): WorkingHoursSchedule | undefined {
    if (this.locked) return
    const next = cloneWorkingHours(this.schedule)
    const shift = next[day].shifts[index]
    if (!shift || shift[edge] === value) return
    shift[edge] = value
    this.typing = `${day}:${index}`
    return this.commit(next)
  }

  canAddBreak(day: WeekdayKey, schedule = this.schedule): boolean {
    const { closed, shifts } = schedule[day]
    return !this.locked && !closed && shifts.length < this.maxShifts
  }

  /**
   * Splits the last shift around a one-hour break. When it is too short for that, adds a shift one hour after it, or
   * an empty one to fill in when the day has no room there.
   */
  addBreak(day: WeekdayKey): WorkingHoursSchedule | undefined {
    const schedule = this.schedule
    const entry = schedule[day]
    const last = entry.shifts.at(-1)
    if (!last || !this.canAddBreak(day)) return
    const withShifts = (...shifts: WorkingHoursShift[]) => {
      const next = cloneWorkingHours(schedule)
      next[day].shifts.splice(-1, 1, ...shifts)
      return next
    }
    const candidates: WorkingHoursSchedule[] = []
    const start = parseWallTime(last.start)
    const end = parseWallTime(last.end)
    if (start !== undefined && end !== undefined) {
      // After midnight the time would mean this morning, so the break of an overnight shift goes before midnight.
      const dayEnd = end === 0 || end < start ? 1440 : end
      if (dayEnd - start >= 120) {
        const middle = Math.floor((start + dayEnd) / 2 / 30) * 30 - 30
        const breakStart = Math.max(start + 30, Math.min(middle, dayEnd - 90))
        candidates.push(withShifts(
          { start: last.start, end: formatWallTime(breakStart) },
          { start: formatWallTime(breakStart + 60), end: last.end },
        ))
      }
      if (dayEnd + 120 <= 1440) {
        candidates.push(withShifts(last, { start: formatWallTime(dayEnd + 60), end: formatWallTime(Math.min(dayEnd + 240, 1440)) }))
      }
    }
    const known = this.validate(schedule).length
    const next = candidates.find(candidate => this.validate(candidate).length <= known)
    if (next) return this.commit(next)
    this.typing = `${day}:${entry.shifts.length}`
    return this.commit(withShifts(last, { start: '', end: '' }))
  }

  removeShift(day: WeekdayKey, index: number): WorkingHoursSchedule | undefined {
    if (this.locked) return
    const next = cloneWorkingHours(this.schedule)
    const entry = next[day]
    if (index < 0 || index >= entry.shifts.length) return
    entry.shifts.splice(index, 1)
    if (entry.shifts.length === 0) entry.closed = true
    this.typing = undefined
    return this.commit(next)
  }

  openCopy(day: WeekdayKey): void {
    if (this.locked) return
    if (this.copySource === day) {
      this.copySource = undefined
      this.copyTargets.clear()
      return
    }
    this.copySource = day
    this.copyTargets = new Set(WEEKDAY_KEYS.filter(item => item !== day && item !== 'sat' && item !== 'sun'))
  }

  closeCopy(): void {
    this.copySource = undefined
    this.copyTargets.clear()
  }

  toggleCopyTarget(day: WeekdayKey): void {
    if (!this.copySource || day === this.copySource) return
    if (this.copyTargets.has(day)) this.copyTargets.delete(day)
    else this.copyTargets.add(day)
  }

  applyCopy(preset?: 'all' | 'weekdays' | 'weekend' | readonly WeekdayKey[]): WorkingHoursSchedule | undefined {
    if (this.locked || !this.copySource) return
    const fromDay = this.copySource
    let targets: WeekdayKey[]
    if (preset === 'all') targets = WEEKDAY_KEYS.filter(item => item !== fromDay)
    else if (preset === 'weekdays') targets = (['mon', 'tue', 'wed', 'thu', 'fri'] as WeekdayKey[]).filter(item => item !== fromDay)
    else if (preset === 'weekend') targets = (['sat', 'sun'] as WeekdayKey[]).filter(item => item !== fromDay)
    else if (Array.isArray(preset)) targets = preset.filter(item => item !== fromDay)
    else targets = [...this.copyTargets].filter(item => item !== fromDay)
    this.copySource = undefined
    this.copyTargets.clear()
    if (!targets.length) return
    const next = copyWorkingHoursDay(this.schedule, fromDay, targets)
    const names = weekdayNames(this.locale)
    this.status = fill(this.labels.copiedStatus, {
      day: names[fromDay].long,
      targets: targets.map(item => names[item].long).join(', '),
    })
    return this.commit(next)
  }

  showValidation(): void {
    this.touched = true
    this.typing = undefined
  }

  reset(): void {
    this.internalSchedule = normalizeWorkingHours(this.options.defaultValue)
    this.copySource = undefined
    this.copyTargets.clear()
    this.touched = false
    this.typing = undefined
    this.status = ''
  }

  get view(): WorkingHoursView {
    const { errorMessage, label, ariaLabel, ariaLabelledby, ariaDescribedby, description, required, firstDayOfWeek } = this.options
    const labels = this.labels
    const schedule = this.schedule
    const names = weekdayNames(this.locale)
    const order = orderedWeekdays(this.locale, firstDayOfWeek)
    const issues = this.options.disabled ? [] : this.validate(schedule)
    const shown = issues.filter(issue => issue.kind !== 'invalid' || this.typing !== `${issue.day}:${issue.shiftIndex}`)

    const days: WorkingHoursDayView[] = order.map(day => {
      const entry = schedule[day]
      const dayName = names[day]
      const shifts: WorkingHoursShiftView[] = entry.closed
        ? []
        : entry.shifts.map((shift, index) => {
            const overnight = isOvernightShift(shift)
            let breakAfter = ''
            const nextShift = entry.shifts[index + 1]
            if (nextShift && !overnight) {
              const endMin = parseWallTime(shift.end)
              const nextStartMin = parseWallTime(nextShift.start)
              if (endMin !== undefined && nextStartMin !== undefined && nextStartMin > endMin) {
                breakAfter = fill(labels.breakBadge, {
                  start: shift.end,
                  end: nextShift.start,
                  duration: formatDurationText(nextStartMin - endMin, labels.hoursUnit, labels.minutesUnit),
                })
              }
            }
            const own = shown.filter(issue => issue.day === day && issue.shiftIndex === index)
            return {
              index,
              start: shift.start,
              // A native time input has no 24:00.
              end: shift.end === '24:00' ? '00:00' : shift.end,
              overnight,
              overnightBadge: overnight ? labels.overnightBadge : '',
              breakAfter,
              error: own[0]?.message ?? '',
              startInvalid: own.some(issue => issue.edges.includes('start')),
              endInvalid: own.some(issue => issue.edges.includes('end')),
              canRemove: !this.locked && entry.shifts.length > 1,
              startLabel: `${dayName.long}: ${labels.startTime} ${index + 1}`,
              endLabel: `${dayName.long}: ${labels.endTime} ${index + 1}`,
              removeLabel: `${dayName.long}: ${labels.removeShift} ${index + 1}`,
            }
          })

      return {
        day,
        label: dayName.long,
        shortLabel: dayName.short,
        closed: entry.closed,
        closedLabel: `${dayName.long}: ${labels.closed}`,
        shifts,
        error: [...new Set(shown.filter(issue => issue.day === day).map(issue => issue.message))].join(' '),
        errorId: `${this.id}-${day}-error`,
        canAddBreak: this.canAddBreak(day),
        addBreakLabel: `${dayName.long}: ${labels.addBreak}`,
        copyLabel: `${dayName.long}: ${labels.copy}`,
        copyOpen: this.copySource === day,
        copyHeading: fill(labels.copyHeading, { day: dayName.long }),
        copyTargets: order
          .filter(target => target !== day)
          .map(target => ({
            day: target,
            label: names[target].long,
            shortLabel: names[target].short,
            checked: this.copyTargets.has(target),
          })),
      }
    })

    const hasOpenDay = WEEKDAY_KEYS.some(day => !schedule[day].closed && schedule[day].shifts.length > 0)
    const behavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    // The message at the end of the editor is far from the day, so it names the day.
    const describe = (issue: WorkingHoursIssue | undefined) => !issue ? ''
      : issue.kind === 'overlap' || issue.kind === 'overnight-overlap' ? issue.message
        : `${names[issue.day].long}: ${issue.message}`
    const validation = this.locked ? '' : describe(issues[0]) || (required && !hasOpenDay ? labels.required : '')
    const error = errorMessage || describe(shown[0]) || (!issues.length && (this.touched || behavior === 'aria') ? validation : '')
    const fieldName = ariaLabel || label

    return {
      schedule,
      serialized: JSON.stringify(schedule),
      days,
      issues,
      groupLabel: ariaLabelledby ? undefined : fieldName || labels.field,
      describedBy: mergeAriaIds(
        ariaDescribedby,
        description ? `${this.id}-description` : undefined,
        error ? `${this.id}-error` : undefined,
      ),
      error,
      customValidity: behavior === 'native' ? validation : '',
      behavior,
      locked: this.locked,
      status: this.status,
      copyAllLabel: labels.copyAll,
      copyWeekdaysLabel: labels.copyWeekdays,
      copyWeekendLabel: labels.copyWeekend,
      copyApplyLabel: labels.copyApply,
      copyCancelLabel: labels.copyCancel,
      closedText: labels.closed,
      addBreakText: labels.addBreak,
      copyText: labels.copy,
    }
  }

  private validate(schedule: WorkingHoursSchedule): WorkingHoursIssue[] {
    return validateWorkingHours(schedule, { allowOvernight: this.options.allowOvernight, locale: this.locale, labels: this.labels })
  }

  private commit(next: WorkingHoursSchedule): WorkingHoursSchedule {
    if (this.options.value === undefined) this.internalSchedule = next
    return next
  }
}

export function syncWorkingHours(root: HTMLElement, view: WorkingHoursView): void {
  const hidden = root.querySelector<HTMLInputElement>('.working-hours-value')
  if (hidden && hidden.value !== view.serialized) hidden.value = view.serialized
  const proxy = root.querySelector<HTMLInputElement>('.working-hours-proxy')
  if (proxy) {
    if (proxy.value !== view.serialized) proxy.value = view.serialized
    proxy.setCustomValidity(view.customValidity)
  }
  for (const dayView of view.days) {
    const toggle = root.querySelector<HTMLInputElement>(`input[data-wh-closed="${dayView.day}"]`)
    if (toggle && toggle.checked !== dayView.closed) toggle.checked = dayView.closed
    for (const input of root.querySelectorAll<HTMLInputElement>(`input[data-wh-time][data-wh-day="${dayView.day}"]`)) {
      const shift = dayView.shifts[Number(input.dataset.whShift)]
      if (!shift) continue
      const isStart = input.dataset.whTime === 'start'
      const value = isStart ? shift.start : shift.end
      if (input.value !== value) input.value = value
      setFieldError(input, dayView.errorId, isStart ? shift.startInvalid : shift.endInvalid)
    }
    for (const target of dayView.copyOpen ? dayView.copyTargets : []) {
      const box = root.querySelector<HTMLInputElement>(`input[data-wh-copy-target="${target.day}"]`)
      if (box && box.checked !== target.checked) box.checked = target.checked
    }
  }
}

export function connectWorkingHours(root: HTMLElement, state: WorkingHoursState, binding: WorkingHoursBinding): () => void {
  const events = new AbortController()
  const { signal } = events
  const update = (next?: WorkingHoursSchedule) => {
    syncWorkingHours(root, state.view)
    if (next) binding.onValueChange(next)
    binding.render()
  }

  const focus = (selector: string) => root.querySelector<HTMLElement>(selector)?.focus()
  // Focus moves before the pressed button goes away, to a control that stays, so it is never lost.
  const focusTime = (day: string, index: number) => focus(`input[data-wh-day="${day}"][data-wh-shift="${index}"][data-wh-time="start"]`)
  const closeCopy = () => {
    const day = root.querySelector<HTMLElement>('[data-wh-copy-open][aria-expanded="true"]')?.dataset.whCopyOpen
    if (day) focus(`[data-wh-copy-open="${day}"]`)
  }

  const handleTime = (target: HTMLInputElement) => {
    const edge = target.dataset.whTime
    const day = target.dataset.whDay as WeekdayKey | undefined
    const index = Number(target.dataset.whShift)
    if ((edge === 'start' || edge === 'end') && day && Number.isInteger(index)) {
      update(state.setShiftTime(day, index, edge, target.value))
    }
  }

  root.addEventListener('input', event => {
    if (event.target instanceof HTMLInputElement && event.target.dataset.whTime) handleTime(event.target)
  }, { signal })

  root.addEventListener('change', event => {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    if (target.dataset.whTime) {
      handleTime(target)
      return
    }
    if (target.dataset.whClosed) {
      update(state.toggleClosed(target.dataset.whClosed as WeekdayKey, target.checked))
      return
    }
    if (target.dataset.whCopyTarget) {
      state.toggleCopyTarget(target.dataset.whCopyTarget as WeekdayKey)
      update()
    }
  }, { signal })

  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null
    if (!target) return
    const addBtn = target.closest<HTMLButtonElement>('[data-wh-add-break]')
    if (addBtn && root.contains(addBtn)) {
      const day = addBtn.dataset.whAddBreak as WeekdayKey
      const next = state.addBreak(day)
      if (next && !state.canAddBreak(day, next)) focusTime(day, 0)
      update(next)
      return
    }
    const removeBtn = target.closest<HTMLButtonElement>('[data-wh-remove-shift]')
    if (removeBtn && root.contains(removeBtn)) {
      const day = removeBtn.dataset.whDay as WeekdayKey
      const index = Number(removeBtn.dataset.whRemoveShift)
      const next = state.removeShift(day, index)
      if (next) focusTime(day, Math.max(0, index - 1))
      update(next)
      return
    }
    const copyOpenBtn = target.closest<HTMLButtonElement>('[data-wh-copy-open]')
    if (copyOpenBtn && root.contains(copyOpenBtn)) {
      state.openCopy(copyOpenBtn.dataset.whCopyOpen as WeekdayKey)
      update()
      return
    }
    const copyPresetBtn = target.closest<HTMLButtonElement>('[data-wh-copy-preset]')
    if (copyPresetBtn && root.contains(copyPresetBtn)) {
      const preset = copyPresetBtn.dataset.whCopyPreset
      closeCopy()
      if (preset === 'all' || preset === 'weekdays' || preset === 'weekend') update(state.applyCopy(preset))
      else if (preset === 'apply') update(state.applyCopy())
      else if (preset === 'cancel') { state.closeCopy(); update() }
    }
  }, { signal })

  redirectProxyFocus(root, '.working-hours-proxy', signal, () =>
    root.querySelector<HTMLElement>('input[data-wh-time][aria-invalid="true"]') ?? root.querySelector<HTMLElement>('input[data-wh-closed]'))

  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.showValidation()
      update()
    },
    invalid: () => {
      state.showValidation()
      update()
    },
    reset: () => {
      state.reset()
      update()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      update()
    },
  })

  return () => events.abort()
}
