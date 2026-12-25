import {
  DateFormatter,
  endOfMonth,
  getDayOfWeek,
  getLocalTimeZone,
  parseAbsolute,
  parseDate,
  parseDateTime,
  parseZonedDateTime,
  startOfMonth,
  startOfWeek,
  toCalendarDate,
  toCalendarDateTime,
  toTimeZone,
  toZoned,
  today as todayInZone,
} from '@internationalized/date'
import type { CalendarDate, CalendarDateTime, DayOfWeek, ZonedDateTime } from '@internationalized/date'
import { dateLocale } from './date.js'
import type { SemanticColor } from './types.js'

export interface ScheduleEvent {
  /** Stable unique identifier. Later duplicates are ignored. */
  id: string
  title: string
  /** ISO date (`YYYY-MM-DD`), local datetime (`YYYY-MM-DDTHH:mm`), offset/UTC timestamp, or zoned datetime. */
  start: string
  /** Optional end date/time. Defaults to `start` for all-day events or +60 minutes for timed events. */
  end?: string
  /**
   * Marks an event as spanning full calendar day(s). Inferred automatically for date-only `start`.
   * Its days are the ones written in `start` and `end`, in every time zone.
   */
  allDay?: boolean
  description?: string
  location?: string
  color?: SemanticColor
  resourceId?: string
  category?: string
  /** Prevents drag, keyboard, and menu moves. */
  locked?: boolean
}

export interface NormalizedScheduleEvent {
  event: ScheduleEvent
  id: string
  allDay: boolean
  startDate: string
  /** Inclusive calendar date (`YYYY-MM-DD`) for all-day events; end calendar date for timed events. */
  endDate: string
  /** Last calendar date the event occupies. An event that ends at midnight does not occupy the next day. */
  lastDate: string
  startEpochMs: number
  endEpochMs: number
  startZoned: ZonedDateTime
  endZoned: ZonedDateTime
  timeZone: string
}

export interface DayBounds {
  day: string
  start: ZonedDateTime
  end: ZonedDateTime
  startMs: number
  endMs: number
  /** Actual elapsed minutes in this calendar day (e.g. 1380 on spring-forward DST, 1500 on fall-back DST). */
  durationMinutes: number
}

export interface DayHourSlot {
  index: number
  hour: number
  minute: number
  /** Minutes elapsed since local midnight of this day. */
  offsetMinutes: number
  /** Actual elapsed minutes represented by this slot. */
  durationMinutes: number
  label: string
  /** True on the second occurrence of an hour during a fall-back clock change. */
  isRepeated: boolean
}

export interface DayTimeSegment {
  event: ScheduleEvent
  id: string
  day: string
  /** Elapsed minutes from local midnight of `day`. */
  startMinute: number
  /** Elapsed minutes from local midnight of `day` (at most `dayDurationMinutes`). */
  endMinute: number
  /** `endMinute`, or later for a short event that needs more room to be readable. */
  visualEndMinute: number
  dayDurationMinutes: number
  /** 0..100 position within the configured visible day window. */
  startPercent: number
  /** 0..100 end position within the configured visible day window. */
  endPercent: number
  continuesBefore: boolean
  continuesAfter: boolean
  lane: number
  laneCount: number
  laneSpan: number
  clusterId: number
  startLabel: string
  endLabel: string
}

export interface AllDaySpan {
  event: ScheduleEvent
  id: string
  startDay: string
  endDay: string
  startColumn: number
  span: number
  track: number
  continuesBefore: boolean
  continuesAfter: boolean
}

export interface AllDayLayout {
  spans: AllDaySpan[]
  trackCount: number
}

export interface MonthGridDay {
  date: string
  dayNumber: number
  inCurrentMonth: boolean
  isToday: boolean
  weekdayIndex: number
}

export interface AgendaDayGroup {
  date: string
  isToday: boolean
  allDay: ScheduleEvent[]
  timed: DayTimeSegment[]
}

export interface ResourceLaneItem {
  event: ScheduleEvent
  id: string
  resourceId: string
  startEpochMs: number
  endEpochMs: number
  startPercent: number
  endPercent: number
  continuesBefore: boolean
  continuesAfter: boolean
  lane: number
  laneCount: number
  /** True when this allocation overlaps another allocation on the same resource. */
  conflict: boolean
}

export interface ResourceLayoutGroup {
  items: ResourceLaneItem[]
  laneCount: number
  hasConflict: boolean
}

export interface ScheduleLayoutOptions {
  timeZone?: string
  locale?: string
  firstDayOfWeek?: DayOfWeek
  startHour?: number
  endHour?: number
  defaultDurationMinutes?: number
  minVisualMinutes?: number
}

export interface ScheduleEventPatch {
  start?: string
  end?: string
  allDay?: boolean
  resourceId?: string
}

const MS_PER_MINUTE = 60_000
const OFFSET_OR_Z_PATTERN = /(?:Z|[+-]\d{2}:\d{2})$/
const MIDNIGHT_PATTERN = /T00:00(?::00(?:\.0+)?)?(?:$|[Z+[-])/

/** Creating a formatter is slow, and every event asks. */
const knownTimeZones = new Map<string, boolean>()

function isTimeZone(timeZone: string): boolean {
  let known = knownTimeZones.get(timeZone)
  if (known === undefined) {
    try {
      known = Boolean(new Intl.DateTimeFormat('en-US', { timeZone }))
    } catch {
      known = false
    }
    knownTimeZones.set(timeZone, known)
  }
  return known
}

export function resolveTimeZone(timeZone?: string): string {
  // An invalid zone falls through to the local one.
  if (timeZone && isTimeZone(timeZone)) return timeZone
  try {
    return getLocalTimeZone() || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function todayIsoDate(timeZone?: string): string {
  return todayInZone(resolveTimeZone(timeZone)).toString()
}

export function parseCalendarDateSafe(value?: string | null): CalendarDate | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  try {
    const datePart = trimmed.includes('T') ? trimmed.slice(0, trimmed.indexOf('T')) : trimmed
    return parseDate(datePart)
  } catch {
    return undefined
  }
}

export function parseScheduleInstant(
  value: string | undefined | null,
  timeZone: string,
): { zoned: ZonedDateTime; dateOnly: boolean } | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  try {
    if (trimmed.includes('[')) {
      return { zoned: toTimeZone(parseZonedDateTime(trimmed), timeZone), dateOnly: false }
    }
    if (trimmed.includes('T')) {
      if (OFFSET_OR_Z_PATTERN.test(trimmed)) {
        return { zoned: parseAbsolute(trimmed, timeZone), dateOnly: false }
      }
      return { zoned: toZoned(parseDateTime(trimmed), timeZone), dateOnly: false }
    }
    return { zoned: toZoned(parseDate(trimmed), timeZone), dateOnly: true }
  } catch {
    return undefined
  }
}

export function formatTimeInZone(epochMs: number, locale: string, timeZone: string): string {
  try {
    return new DateFormatter(locale, { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(epochMs))
  } catch {
    const d = new Date(epochMs)
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
  }
}

export function formatDayHeading(dayIso: string, locale: string, options?: Intl.DateTimeFormatOptions): string {
  const date = parseCalendarDateSafe(dayIso)
  if (!date) return dayIso
  return new DateFormatter(dateLocale(locale), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(date.toDate('UTC'))
}

export function getDayBounds(dayIso: string, timeZone?: string): DayBounds {
  const tz = resolveTimeZone(timeZone)
  const date = parseCalendarDateSafe(dayIso) ?? todayInZone(tz)
  const start = toZoned(date, tz)
  const end = toZoned(date.add({ days: 1 }), tz)
  const startMs = start.toDate().getTime()
  const endMs = end.toDate().getTime()
  return {
    day: date.toString(),
    start,
    end,
    startMs,
    endMs,
    durationMinutes: Math.max(60, Math.round((endMs - startMs) / MS_PER_MINUTE)),
  }
}

export function addDaysIso(dayIso: string, deltaDays: number): string {
  const date = parseCalendarDateSafe(dayIso)
  if (!date) return dayIso
  return date.add({ days: deltaDays }).toString()
}

export function diffDaysIso(startIso: string, endIso: string): number {
  const a = parseCalendarDateSafe(startIso)
  const b = parseCalendarDateSafe(endIso)
  if (!a || !b) return 0
  return Math.round((b.toDate('UTC').getTime() - a.toDate('UTC').getTime()) / (86_400 * 1000))
}

export function enumerateDays(startIso: string, endIso: string): string[] {
  const start = parseCalendarDateSafe(startIso)
  const end = parseCalendarDateSafe(endIso)
  if (!start || !end) return []
  const count = diffDaysIso(start.toString(), end.toString())
  if (count < 0) return []
  const days: string[] = []
  const capped = Math.min(count, 3660)
  for (let offset = 0; offset <= capped; offset++) {
    days.push(start.add({ days: offset }).toString())
  }
  return days
}

export function buildWeekDays(
  anchorIso: string,
  options: { locale?: string; firstDayOfWeek?: DayOfWeek } = {},
): string[] {
  const loc = dateLocale(options.locale)
  const anchor = parseCalendarDateSafe(anchorIso) ?? todayInZone(resolveTimeZone())
  const first = startOfWeek(anchor, loc, options.firstDayOfWeek)
  return Array.from({ length: 7 }, (_, i) => first.add({ days: i }).toString())
}

export function buildMonthGrid(
  anchorIso: string,
  options: { locale?: string; firstDayOfWeek?: DayOfWeek; today?: string; sixWeeks?: boolean } = {},
): MonthGridDay[][] {
  const loc = dateLocale(options.locale)
  const anchor = parseCalendarDateSafe(anchorIso) ?? todayInZone(resolveTimeZone())
  const todayStr = options.today ?? todayIsoDate()
  const monthStart = startOfMonth(anchor)
  const monthEnd = endOfMonth(anchor)
  const gridStart = startOfWeek(monthStart, loc, options.firstDayOfWeek)
  const naturalEnd = startOfWeek(monthEnd, loc, options.firstDayOfWeek).add({ days: 6 })
  const naturalWeeks = Math.max(1, Math.round((diffDaysIso(gridStart.toString(), naturalEnd.toString()) + 1) / 7))
  const weekCount = options.sixWeeks ? 6 : naturalWeeks

  const rows: MonthGridDay[][] = []
  let cursor = gridStart
  for (let week = 0; week < weekCount; week++) {
    const row: MonthGridDay[] = []
    for (let col = 0; col < 7; col++) {
      const iso = cursor.toString()
      row.push({
        date: iso,
        dayNumber: cursor.day,
        inCurrentMonth: cursor.month === anchor.month && cursor.year === anchor.year,
        isToday: iso === todayStr,
        weekdayIndex: getDayOfWeek(cursor, loc, options.firstDayOfWeek),
      })
      cursor = cursor.add({ days: 1 })
    }
    rows.push(row)
  }
  return rows
}

/**
 * Generates DST-aware hour slots for a single calendar day.
 * On spring-forward days (e.g. 23h), the skipped local hour is omitted.
 * On fall-back days (e.g. 25h), the repeated local hour appears twice with `isRepeated: true` on the second slot.
 */
export function getDayHourSlots(
  dayIso: string,
  options: { timeZone?: string; locale?: string; startHour?: number; endHour?: number } = {},
): DayHourSlot[] {
  const tz = resolveTimeZone(options.timeZone)
  const loc = dateLocale(options.locale)
  const bounds = getDayBounds(dayIso, tz)
  const startHour = Math.max(0, Math.min(23, options.startHour ?? 0))
  const endHour = Math.max(startHour + 1, Math.min(24, options.endHour ?? 24))

  const slots: DayHourSlot[] = []
  const seenHours = new Set<number>()
  let cursor = bounds.start
  let index = 0

  while (cursor.toDate().getTime() < bounds.endMs && index < 30) {
    // A clock change of half an hour starts a slot in the middle of an hour. The next one is on the hour again.
    const next = cursor.add({ minutes: 60 - cursor.minute })
    const cursorMs = cursor.toDate().getTime()
    const nextMs = Math.min(next.toDate().getTime(), bounds.endMs)
    const offsetMinutes = Math.round((cursorMs - bounds.startMs) / MS_PER_MINUTE)
    const durationMinutes = Math.max(1, Math.round((nextMs - cursorMs) / MS_PER_MINUTE))
    const hour = cursor.hour
    const isRepeated = seenHours.has(hour)
    seenHours.add(hour)

    const inWindow = hour >= startHour && (endHour === 24 ? true : hour < endHour)
    if (inWindow) {
      slots.push({
        index: slots.length,
        hour,
        minute: cursor.minute,
        offsetMinutes,
        durationMinutes,
        label: formatTimeInZone(cursorMs, loc, tz),
        isRepeated,
      })
    }
    if (nextMs <= cursorMs) break
    cursor = next
    index++
  }

  return slots
}

interface NormalizedEntry { key: string; item: NormalizedScheduleEvent | undefined }

/** Time zone arithmetic is slow, and most events are the same when one of them changes. */
const normalizedEvents = new WeakMap<ScheduleEvent, NormalizedEntry>()

function normalizeEvent(event: ScheduleEvent, tz: string, defaultDuration: number): NormalizedScheduleEvent | undefined {
  // The owner may change the same object in place, as reactive state does.
  const key = JSON.stringify([event.id, event.start, event.end, event.allDay, tz, defaultDuration])
  const known = normalizedEvents.get(event)
  if (known?.key === key) return known.item
  const item = readEvent(event, tz, defaultDuration)
  normalizedEvents.set(event, { key, item })
  return item
}

function readEvent(event: ScheduleEvent, tz: string, defaultDuration: number): NormalizedScheduleEvent | undefined {
  const parsedStart = parseScheduleInstant(event.start, tz)
  if (!parsedStart) return undefined
  const parsedEnd = event.end ? parseScheduleInstant(event.end, tz) : undefined
  const allDay = event.allDay ?? (parsedStart.dateOnly && (!parsedEnd || parsedEnd.dateOnly))

  if (allDay) {
    // The written days, because midnight in one time zone is another day in the next one.
    const startDate = parseCalendarDateSafe(event.start) ?? toCalendarDate(parsedStart.zoned)
    let endDate = (parsedEnd && parseCalendarDateSafe(event.end)) || startDate
    // If an all-day event was specified with a timed end at exact midnight of a later day, treat end as exclusive.
    if (parsedEnd && MIDNIGHT_PATTERN.test(event.end!) && endDate.compare(startDate) > 0) {
      endDate = endDate.subtract({ days: 1 })
    }
    if (endDate.compare(startDate) < 0) endDate = startDate
    const startZoned = toZoned(startDate, tz)
    const endZoned = toZoned(endDate.add({ days: 1 }), tz)
    return {
      event,
      id: event.id,
      allDay: true,
      startDate: startDate.toString(),
      endDate: endDate.toString(),
      lastDate: endDate.toString(),
      startEpochMs: startZoned.toDate().getTime(),
      endEpochMs: endZoned.toDate().getTime(),
      startZoned,
      endZoned,
      timeZone: tz,
    }
  }

  const startZoned = parsedStart.zoned
  const startEpochMs = startZoned.toDate().getTime()
  let endZoned = parsedEnd ? parsedEnd.zoned : startZoned.add({ minutes: defaultDuration })
  let endEpochMs = endZoned.toDate().getTime()
  if (endEpochMs < startEpochMs) {
    endZoned = startZoned
    endEpochMs = startEpochMs
  }
  return {
    event,
    id: event.id,
    allDay: false,
    startDate: toCalendarDate(startZoned).toString(),
    endDate: toCalendarDate(endZoned).toString(),
    lastDate: toCalendarDate(endEpochMs > startEpochMs ? endZoned.subtract({ milliseconds: 1 }) : endZoned).toString(),
    startEpochMs,
    endEpochMs,
    startZoned,
    endZoned,
    timeZone: tz,
  }
}

export function normalizeScheduleEvents(
  events: readonly ScheduleEvent[],
  options: { timeZone?: string; defaultDurationMinutes?: number } = {},
): NormalizedScheduleEvent[] {
  const tz = resolveTimeZone(options.timeZone)
  const defaultDuration = Math.max(1, options.defaultDurationMinutes ?? 60)
  const seen = new Set<string>()
  const normalized: NormalizedScheduleEvent[] = []
  for (const event of events) {
    if (!event || !event.id || seen.has(event.id)) continue
    const item = normalizeEvent(event, tz, defaultDuration)
    if (!item) continue
    seen.add(event.id)
    normalized.push(item)
  }
  return normalized
}

/**
 * Greedy horizontal track packing for all-day events across a contiguous list of calendar days.
 */
export function layoutAllDayEvents(
  events: readonly ScheduleEvent[],
  rangeDays: readonly string[],
  options: { timeZone?: string } = {},
): AllDayLayout {
  return layoutNormalizedAllDay(normalizeScheduleEvents(events, options), rangeDays)
}

/** `layoutAllDayEvents` for events that are normalized already. */
export function layoutNormalizedAllDay(events: readonly NormalizedScheduleEvent[], rangeDays: readonly string[]): AllDayLayout {
  if (rangeDays.length === 0) return { spans: [], trackCount: 0 }
  const firstDay = rangeDays[0]!
  const lastDay = rangeDays[rangeDays.length - 1]!
  const dayIndex = new Map<string, number>()
  rangeDays.forEach((d, i) => dayIndex.set(d, i))

  const normalized = events.filter(item => item.allDay)
  const candidates: Omit<AllDaySpan, 'track'>[] = []

  for (const item of normalized) {
    if (item.endDate < firstDay || item.startDate > lastDay) continue
    const clampedStart = item.startDate < firstDay ? firstDay : item.startDate
    const clampedEnd = item.endDate > lastDay ? lastDay : item.endDate
    const startColumn = dayIndex.get(clampedStart)
    const endColumn = dayIndex.get(clampedEnd)
    if (startColumn === undefined || endColumn === undefined) continue
    candidates.push({
      event: item.event,
      id: item.id,
      startDay: clampedStart,
      endDay: clampedEnd,
      startColumn,
      span: endColumn - startColumn + 1,
      continuesBefore: item.startDate < firstDay,
      continuesAfter: item.endDate > lastDay,
    })
  }

  candidates.sort((a, b) =>
    a.startColumn - b.startColumn
    || b.span - a.span
    || a.event.title.localeCompare(b.event.title)
    || a.id.localeCompare(b.id),
  )

  // Track end column (exclusive) per track row.
  const trackEnds: number[] = []
  const spans: AllDaySpan[] = []

  for (const candidate of candidates) {
    const endCol = candidate.startColumn + candidate.span
    let assigned = -1
    for (let t = 0; t < trackEnds.length; t++) {
      if (trackEnds[t]! <= candidate.startColumn) {
        assigned = t
        trackEnds[t] = endCol
        break
      }
    }
    if (assigned === -1) {
      assigned = trackEnds.length
      trackEnds.push(endCol)
    }
    spans.push({ ...candidate, track: assigned })
  }

  return { spans, trackCount: trackEnds.length }
}

interface RawSegment {
  event: ScheduleEvent
  id: string
  day: string
  startMinute: number
  endMinute: number
  effectiveEndMinute: number
  dayDurationMinutes: number
  continuesBefore: boolean
  continuesAfter: boolean
  startLabel: string
  endLabel: string
}

/**
 * Computes non-overlapping side-by-side column lanes for timed events on a single calendar day.
 * Splits events crossing midnight cleanly and respects DST day lengths (23h / 24h / 25h).
 */
export function layoutDayEvents(
  events: readonly ScheduleEvent[],
  dayIso: string,
  options: ScheduleLayoutOptions = {},
): DayTimeSegment[] {
  return layoutNormalizedDay(normalizeScheduleEvents(events, options), dayIso, options)
}

/** `layoutDayEvents` for events that are normalized already. */
export function layoutNormalizedDay(
  events: readonly NormalizedScheduleEvent[],
  dayIso: string,
  options: ScheduleLayoutOptions = {},
): DayTimeSegment[] {
  const tz = resolveTimeZone(options.timeZone)
  const loc = dateLocale(options.locale)
  const bounds = getDayBounds(dayIso, tz)
  const minVisual = Math.max(1, options.minVisualMinutes ?? 15)

  const slots = getDayHourSlots(bounds.day, {
    timeZone: tz,
    locale: loc,
    startHour: options.startHour ?? 0,
    endHour: options.endHour ?? 24,
  })
  const windowStartMin = slots.length > 0 ? slots[0]!.offsetMinutes : 0
  const lastSlot = slots[slots.length - 1]
  const windowEndMin = lastSlot ? lastSlot.offsetMinutes + lastSlot.durationMinutes : bounds.durationMinutes
  const windowSpan = Math.max(1, windowEndMin - windowStartMin)

  const normalized = events.filter(item => !item.allDay)
  const raw: RawSegment[] = []

  for (const item of normalized) {
    const isInstant = item.startEpochMs === item.endEpochMs
    if (isInstant) {
      if (item.startEpochMs < bounds.startMs || item.startEpochMs >= bounds.endMs) continue
    } else {
      // Half-open [start, end) intersection with [bounds.startMs, bounds.endMs):
      // an event ending at exact midnight 00:00 of `dayIso` does NOT bleed onto `dayIso`.
      if (item.endEpochMs <= bounds.startMs || item.startEpochMs >= bounds.endMs) continue
    }

    const continuesBefore = item.startEpochMs < bounds.startMs
    const continuesAfter = item.endEpochMs > bounds.endMs
    const clampedStartMs = Math.max(item.startEpochMs, bounds.startMs)
    const clampedEndMs = Math.min(item.endEpochMs, bounds.endMs)
    const startMinute = Math.max(0, Math.round((clampedStartMs - bounds.startMs) / MS_PER_MINUTE))
    const endMinute = Math.min(bounds.durationMinutes, Math.max(startMinute, Math.round((clampedEndMs - bounds.startMs) / MS_PER_MINUTE)))
    const effectiveEndMinute = Math.min(bounds.durationMinutes, Math.max(endMinute, startMinute + minVisual))

    raw.push({
      event: item.event,
      id: item.id,
      day: bounds.day,
      startMinute,
      endMinute,
      effectiveEndMinute,
      dayDurationMinutes: bounds.durationMinutes,
      continuesBefore,
      continuesAfter,
      startLabel: formatTimeInZone(clampedStartMs, loc, tz),
      endLabel: formatTimeInZone(clampedEndMs, loc, tz),
    })
  }

  raw.sort((a, b) =>
    a.startMinute - b.startMinute
    || (b.endMinute - b.startMinute) - (a.endMinute - a.startMinute)
    || a.event.title.localeCompare(b.event.title)
    || a.id.localeCompare(b.id),
  )

  // Partition into connected overlap clusters via sweep line.
  const clusters: RawSegment[][] = []
  let currentCluster: RawSegment[] = []
  let clusterMaxEnd = -1

  for (const seg of raw) {
    if (currentCluster.length === 0) {
      currentCluster = [seg]
      clusterMaxEnd = seg.effectiveEndMinute
    } else if (seg.startMinute < clusterMaxEnd) {
      currentCluster.push(seg)
      if (seg.effectiveEndMinute > clusterMaxEnd) clusterMaxEnd = seg.effectiveEndMinute
    } else {
      clusters.push(currentCluster)
      currentCluster = [seg]
      clusterMaxEnd = seg.effectiveEndMinute
    }
  }
  if (currentCluster.length > 0) clusters.push(currentCluster)

  const result: DayTimeSegment[] = []
  clusters.forEach((cluster, clusterId) => {
    const laneEnds: number[] = []
    const placed: { seg: RawSegment; lane: number }[] = []
    const byLane: RawSegment[][] = []

    for (const seg of cluster) {
      let lane = -1
      for (let i = 0; i < laneEnds.length; i++) {
        if (laneEnds[i]! <= seg.startMinute) {
          lane = i
          laneEnds[i] = seg.effectiveEndMinute
          break
        }
      }
      if (lane === -1) {
        lane = laneEnds.length
        laneEnds.push(seg.effectiveEndMinute)
      }
      placed.push({ seg, lane })
      ;(byLane[lane] ??= []).push(seg)
    }

    const laneCount = Math.max(1, laneEnds.length)

    // Compute how many adjacent lanes each segment can expand into without colliding.
    for (const entry of placed) {
      let laneSpan = 1
      while (entry.lane + laneSpan < laneCount) {
        const targetLane = entry.lane + laneSpan
        const blocked = byLane[targetLane]!.some(other =>
          other.startMinute < entry.seg.effectiveEndMinute
          && entry.seg.startMinute < other.effectiveEndMinute,
        )
        if (blocked) break
        laneSpan++
      }

      const visStart = Math.max(windowStartMin, Math.min(windowEndMin, entry.seg.startMinute))
      const visEnd = Math.max(visStart, Math.min(windowEndMin, entry.seg.effectiveEndMinute))
      const startPercent = Number((((visStart - windowStartMin) / windowSpan) * 100).toFixed(4))
      const endPercent = Number((((visEnd - windowStartMin) / windowSpan) * 100).toFixed(4))

      result.push({
        event: entry.seg.event,
        id: entry.seg.id,
        day: entry.seg.day,
        startMinute: entry.seg.startMinute,
        endMinute: entry.seg.endMinute,
        visualEndMinute: entry.seg.effectiveEndMinute,
        dayDurationMinutes: entry.seg.dayDurationMinutes,
        startPercent,
        endPercent,
        continuesBefore: entry.seg.continuesBefore,
        continuesAfter: entry.seg.continuesAfter,
        lane: entry.lane,
        laneCount,
        laneSpan,
        clusterId,
        startLabel: entry.seg.startLabel,
        endLabel: entry.seg.endLabel,
      })
    }
  })

  return result
}

/**
 * Groups events chronologically by day, placing all-day events first and splitting
 * multi-day and overnight events cleanly onto every spanned day.
 */
export function groupEventsByDay(
  events: readonly ScheduleEvent[],
  options: {
    timeZone?: string
    locale?: string
    startDate?: string
    endDate?: string
    today?: string
    showEmptyDays?: boolean
  } = {},
): AgendaDayGroup[] {
  const tz = resolveTimeZone(options.timeZone)
  const loc = dateLocale(options.locale)
  const todayStr = options.today ?? todayIsoDate(tz)
  const normalized = normalizeScheduleEvents(events, { timeZone: tz })

  const daySet = new Set<string>()
  const rangeStart = parseCalendarDateSafe(options.startDate)?.toString()
  const rangeEnd = parseCalendarDateSafe(options.endDate)?.toString()

  if (options.showEmptyDays && rangeStart && rangeEnd) {
    for (const day of enumerateDays(rangeStart, rangeEnd)) daySet.add(day)
  }

  const byDay = new Map<string, NormalizedScheduleEvent[]>()
  for (const item of normalized) {
    const clampedStart = rangeStart && item.startDate < rangeStart ? rangeStart : item.startDate
    const clampedEnd = rangeEnd && item.lastDate > rangeEnd ? rangeEnd : item.lastDate
    if (clampedStart > clampedEnd) continue
    for (const day of enumerateDays(clampedStart, clampedEnd)) {
      daySet.add(day)
      const list = byDay.get(day)
      if (list) list.push(item)
      else byDay.set(day, [item])
    }
  }

  const groups: AgendaDayGroup[] = []
  for (const day of [...daySet].sort()) {
    const items = byDay.get(day) ?? []
    const allDay = items
      .filter(item => item.allDay)
      .map(item => item.event)
      .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
    const timed = layoutNormalizedDay(items, day, { timeZone: tz, locale: loc })
    if (!options.showEmptyDays && allDay.length === 0 && timed.length === 0) continue
    groups.push({ date: day, isToday: day === todayStr, allDay, timed })
  }

  return groups
}

/**
 * Lays out resource allocations across a time range `[rangeStartDay..rangeEndDay]`,
 * packing overlapping bookings into sub-lanes and flagging double-booking conflicts.
 */
export function layoutResourceAllocations(
  events: readonly ScheduleEvent[],
  rangeStartDay: string,
  rangeEndDay: string,
  options: {
    timeZone?: string
    startHour?: number
    endHour?: number
    /** Place bookings in whole day columns, for a range where hours are too narrow to read. */
    wholeDays?: boolean
    /** Bookings closer than this do not share a lane, because a short one is drawn wider than it is. */
    minVisualMinutes?: number
  } = {},
): Map<string, ResourceLayoutGroup> {
  return layoutNormalizedResources(normalizeScheduleEvents(events, options), rangeStartDay, rangeEndDay, options)
}

/** `layoutResourceAllocations` for events that are normalized already. */
export function layoutNormalizedResources(
  events: readonly NormalizedScheduleEvent[],
  rangeStartDay: string,
  rangeEndDay: string,
  options: Parameters<typeof layoutResourceAllocations>[3] = {},
): Map<string, ResourceLayoutGroup> {
  const tz = resolveTimeZone(options.timeZone)
  const startBounds = getDayBounds(rangeStartDay, tz)
  const endBounds = getDayBounds(rangeEndDay, tz)
  const singleDay = startBounds.day === endBounds.day

  let windowStartMs = startBounds.startMs
  let windowEndMs = endBounds.endMs
  if (singleDay && (options.startHour !== undefined || options.endHour !== undefined)) {
    const slots = getDayHourSlots(startBounds.day, {
      timeZone: tz,
      startHour: options.startHour ?? 0,
      endHour: options.endHour ?? 24,
    })
    if (slots.length > 0) {
      const first = slots[0]!
      const last = slots[slots.length - 1]!
      windowStartMs = startBounds.startMs + first.offsetMinutes * MS_PER_MINUTE
      windowEndMs = startBounds.startMs + (last.offsetMinutes + last.durationMinutes) * MS_PER_MINUTE
    }
  }

  const dayCount = diffDaysIso(startBounds.day, endBounds.day) + 1
  const total = options.wholeDays ? dayCount : Math.max(MS_PER_MINUTE, windowEndMs - windowStartMs)
  const minSize = options.wholeDays ? 1 : Math.max(1, options.minVisualMinutes ?? 1) * MS_PER_MINUTE
  const byResource = new Map<string, NormalizedScheduleEvent[]>()
  for (const item of events) {
    const { resourceId } = item.event
    if (!resourceId) continue
    const list = byResource.get(resourceId)
    if (list) list.push(item)
    else byResource.set(resourceId, [item])
  }

  const percent = (value: number) => Number(((value / total) * 100).toFixed(4))
  const result = new Map<string, ResourceLayoutGroup>()
  for (const [resourceId, list] of byResource) {
    list.sort((a, b) =>
      a.startEpochMs - b.startEpochMs
      || (b.endEpochMs - b.startEpochMs) - (a.endEpochMs - a.startEpochMs)
      || a.id.localeCompare(b.id),
    )
    // In start order an overlap is always with the booking that ends last so far. A booking without a length
    // overlaps only what surrounds it.
    const conflicts = new Set<string>()
    let latest: NormalizedScheduleEvent | undefined
    for (const item of list) {
      if (latest && item.startEpochMs < latest.endEpochMs && latest.startEpochMs < item.endEpochMs) {
        conflicts.add(item.id)
        conflicts.add(latest.id)
      }
      if (!latest || item.endEpochMs > latest.endEpochMs) latest = item
    }

    const laneEnds: number[] = []
    const items: ResourceLaneItem[] = []
    for (const item of list) {
      const instant = item.startEpochMs === item.endEpochMs
      if (instant ? item.startEpochMs < windowStartMs || item.startEpochMs >= windowEndMs
        : item.endEpochMs <= windowStartMs || item.startEpochMs >= windowEndMs) continue
      const start = options.wholeDays
        ? Math.max(0, diffDaysIso(startBounds.day, item.startDate))
        : Math.max(windowStartMs, item.startEpochMs) - windowStartMs
      const end = options.wholeDays
        ? Math.min(dayCount, diffDaysIso(startBounds.day, item.lastDate) + 1)
        : Math.min(windowEndMs, Math.max(item.endEpochMs, windowStartMs + start + MS_PER_MINUTE)) - windowStartMs
      let lane = laneEnds.findIndex(taken => taken <= start)
      if (lane === -1) lane = laneEnds.length
      laneEnds[lane] = Math.max(end, start + minSize)

      items.push({
        event: item.event,
        id: item.id,
        resourceId,
        startEpochMs: item.startEpochMs,
        endEpochMs: item.endEpochMs,
        startPercent: percent(start),
        endPercent: percent(end),
        continuesBefore: item.startEpochMs < windowStartMs,
        continuesAfter: item.endEpochMs > windowEndMs,
        lane,
        laneCount: 1,
        conflict: conflicts.has(item.id),
      })
    }
    if (!items.length) continue

    const laneCount = laneEnds.length
    for (const entry of items) entry.laneCount = laneCount
    result.set(resourceId, { items, laneCount, hasConflict: items.some(({ conflict }) => conflict) })
  }

  return result
}

export interface TimeAxisRow {
  key: string
  hour: number
  /** The second of two equal hours on the day the clocks go back. */
  repeated: boolean
  label: string
}

/**
 * The hour rows shared by several days. A day on which the clocks change has an hour less or more than the
 * others, so a row belongs to a clock hour and not to a number of minutes since midnight.
 */
export class TimeAxis {
  readonly rows: TimeAxisRow[] = []
  private readonly slots = new Map<string, { row: number; minute: number; from: number; to: number }[]>()

  constructor(days: readonly string[], options: { timeZone?: string; locale?: string; startHour?: number; endHour?: number } = {}) {
    const byDay = days.map(day => ({ day, slots: getDayHourSlots(day, options) }))
    const rows = new Map<string, TimeAxisRow>()
    const rowKey = (hour: number, repeated: boolean) => `${hour}${repeated ? 'r' : ''}`
    for (const { slots } of byDay) {
      for (const { hour, isRepeated, minute, label } of slots) {
        const key = rowKey(hour, isRepeated)
        if (!rows.has(key) || minute === 0) rows.set(key, { key, hour, repeated: isRepeated, label })
      }
    }
    this.rows = [...rows.values()].sort((a, b) => a.hour - b.hour || Number(a.repeated) - Number(b.repeated))
    const index = new Map(this.rows.map(({ key }, at) => [key, at]))
    for (const { day, slots } of byDay) {
      this.slots.set(day, slots.map(slot => ({
        row: index.get(rowKey(slot.hour, slot.isRepeated))!,
        minute: slot.minute,
        from: slot.offsetMinutes,
        to: slot.offsetMinutes + slot.durationMinutes,
      })))
    }
  }

  /** Position in rows of a minute since midnight. An end belongs to the row it closes, not to the one after it. */
  position(day: string, minutes: number, end = false): number {
    const slots = this.slots.get(day)
    if (!slots?.length || minutes < slots[0]!.from) return 0
    for (const { row, minute, from, to } of slots) {
      if (end ? minutes <= to : minutes < to) return row + (minute + minutes - from) / 60
    }
    return this.rows.length
  }

  /** Clock time in minutes at a position in rows. */
  clockMinutes(position: number): number {
    const at = Math.max(0, Math.min(this.rows.length - 1, Math.floor(position)))
    return ((this.rows[at]?.hour ?? 0) + Math.max(0, Math.min(1, position - at))) * 60
  }

  /** Whether a day has this row. The hour that is skipped in spring exists only on the other days. */
  has(day: string, row: number): boolean {
    return this.slots.get(day)?.some(slot => slot.row === row) ?? false
  }
}

/** An axis for `startHour`..`endHour`, with more hours when a segment would lie completely outside them. */
export function createTimeAxis(
  days: readonly string[],
  segments: readonly Pick<DayTimeSegment, 'day' | 'startMinute' | 'endMinute'>[],
  options: { timeZone?: string; locale?: string; startHour: number; endHour: number },
): TimeAxis {
  let { startHour, endHour } = options
  if (startHour > 0 || endHour < 24) {
    const whole = new TimeAxis(days, { ...options, startHour: 0, endHour: 24 })
    const first = startHour
    const last = endHour
    for (const { day, startMinute, endMinute } of segments) {
      const from = whole.clockMinutes(whole.position(day, startMinute)) / 60
      const to = whole.clockMinutes(whole.position(day, endMinute, endMinute > startMinute) - (endMinute > startMinute ? 1e-6 : 0)) / 60
      if (to < first) startHour = Math.min(startHour, Math.floor(from))
      if (from >= last) endHour = Math.max(endHour, Math.floor(to) + 1)
    }
  }
  return new TimeAxis(days, { ...options, startHour, endHour })
}

/** ISO 8601 week number: week 1 holds the first Thursday of the year. */
export function isoWeekNumber(dayIso: string): number {
  const date = parseCalendarDateSafe(dayIso)
  if (!date) return 0
  const thursday = date.add({ days: 3 - getDayOfWeek(date, 'en-US', 'mon') })
  return Math.floor(diffDaysIso(`${String(thursday.year).padStart(4, '0')}-01-01`, thursday.toString()) / 7) + 1
}

type ScheduleValueKind = 'date' | 'local' | 'offset' | 'zoned'

function valueKind(value: string): ScheduleValueKind {
  if (value.includes('[')) return 'zoned'
  if (!value.includes('T')) return 'date'
  return OFFSET_OR_Z_PATTERN.test(value) ? 'offset' : 'local'
}

/** Writes a time the way the owner wrote `like`, so the owner can store it in the same place. */
function formatLike(like: string, zoned: ZonedDateTime): string {
  const kind = valueKind(like)
  if (kind === 'zoned') return toTimeZone(zoned, parseZonedDateTime(like.trim()).timeZone).toString()
  if (kind === 'offset') return zoned.toAbsoluteString()
  const local = toCalendarDateTime(zoned).toString()
  return local.endsWith(':00') && !local.includes('.') ? local.slice(0, -3) : local
}

/** A local time names only the first of two equal hours, so this one would be read back as an earlier moment. */
function isLost(like: string, zoned: ZonedDateTime): boolean {
  const kind = valueKind(like)
  return (kind === 'local' || kind === 'date') && toZoned(toCalendarDateTime(zoned), zoned.timeZone).compare(zoned) !== 0
}

function addClockTime(zoned: ZonedDateTime, days: number, milliseconds: number): ZonedDateTime {
  const clock: CalendarDateTime = toCalendarDateTime(zoned).add({ days }).add({ milliseconds })
  return toZoned(clock, zoned.timeZone)
}

/** Real minutes later or earlier. Where a local time cannot say which of two equal hours it means, clock minutes. */
function addMinutes(like: string, zoned: ZonedDateTime, minutes: number): ZonedDateTime {
  if (minutes === 0) return zoned
  const moved = zoned.add({ minutes })
  const kind = valueKind(like)
  if (kind === 'zoned' || kind === 'offset') return moved
  const crossedFallBack = minutes > 0 ? moved.offset < zoned.offset : moved.offset > zoned.offset
  return crossedFallBack || isLost(like, moved) ? addClockTime(zoned, 0, minutes * MS_PER_MINUTE) : moved
}

function shiftDatePart(value: string, days: number): string {
  const trimmed = value.trim()
  return addDaysIso(trimmed.slice(0, 10), days) + trimmed.slice(10)
}

/**
 * Shifts an ISO date or datetime string by `deltaDays` and `deltaMinutes`,
 * preserving date-only vs timed format and handling DST transitions and month ends.
 * Days keep the clock time; minutes are real minutes.
 */
export function shiftScheduleDate(
  value: string,
  deltaDays: number,
  deltaMinutes = 0,
  timeZone?: string,
): string {
  const parsed = parseScheduleInstant(value, resolveTimeZone(timeZone))
  if (!parsed) return value
  if (parsed.dateOnly && deltaMinutes === 0) {
    return toCalendarDate(parsed.zoned).add({ days: deltaDays }).toString()
  }
  if (deltaDays === 0 && deltaMinutes === 0) return value
  return formatLike(value, addMinutes(value, deltaDays ? parsed.zoned.add({ days: deltaDays }) : parsed.zoned, deltaMinutes))
}

export interface ScheduleTimes {
  start: string
  end?: string
}

/** `days` keep the clock time. `minutes` are real minutes, or clock minutes with `clock`, as on an hour grid. */
export interface ScheduleShift { days?: number; minutes?: number; clock?: boolean }

const normalizeOne = (event: ScheduleEvent, timeZone?: string) => normalizeScheduleEvents([event], { timeZone })[0]

/**
 * New times of an event that starts later or earlier. An event within one day keeps its length, so an hour stays
 * an hour on a day the clocks change. An event over midnight keeps its clock times. All-day events keep their days.
 */
export function shiftScheduleEvent(event: ScheduleEvent, shift: ScheduleShift, timeZone?: string): ScheduleTimes {
  const { days = 0, minutes = 0 } = shift
  const item = normalizeOne(event, timeZone)
  if (!item || (!days && !minutes)) return { start: event.start, end: event.end }
  if (item.allDay) return { start: shiftDatePart(event.start, days), end: event.end && shiftDatePart(event.end, days) }
  const target = shift.clock
    ? addClockTime(item.startZoned, days, minutes * MS_PER_MINUTE)
    : addMinutes(event.start, days ? item.startZoned.add({ days }) : item.startZoned, minutes)
  const start = valueKind(event.start) === 'date' && target.hour === 0 && target.minute === 0
    ? toCalendarDate(target).toString()
    : formatLike(event.start, target)
  if (!event.end) return { start, end: undefined }
  const length = item.endEpochMs - item.startEpochMs
  let end = target.add({ milliseconds: length })
  if (item.startDate !== item.lastDate || isLost(event.end, end)) {
    const clockLength = toCalendarDateTime(item.endZoned).toDate('UTC').getTime() - toCalendarDateTime(item.startZoned).toDate('UTC').getTime()
    const clockEnd = addClockTime(target, 0, clockLength)
    if (length === 0 || clockEnd.compare(target) > 0) end = clockEnd
  }
  return { start, end: formatLike(event.end, end) }
}

/** New times of an event that ends later or earlier, or `undefined` when it cannot. It never gets shorter than `minimum`. */
export function resizeScheduleEvent(
  event: ScheduleEvent,
  change: { days?: number; minutes?: number; minimum?: number },
  timeZone?: string,
): ScheduleTimes | undefined {
  const item = normalizeOne(event, timeZone)
  if (!item) return undefined
  const { days = 0, minutes = 0, minimum = 0 } = change
  if (item.allDay) {
    if (!days || addDaysIso(item.endDate, days) < item.startDate) return undefined
    return { start: event.start, end: shiftDatePart(event.end ?? event.start, days) }
  }
  const like = event.end ?? (valueKind(event.start) === 'date' ? `${event.start}T00:00` : event.start)
  let end = addMinutes(like, item.endZoned, minutes)
  const shortest = addMinutes(like, item.startZoned, minimum)
  if (minutes < 0 && end.compare(shortest) < 0) end = shortest
  if (minutes < 0 ? end.compare(item.endZoned) >= 0 : end.compare(item.endZoned) <= 0) return undefined
  return { start: event.start, end: formatLike(like, end) }
}

/** The day and time of an event in the language of the reader, such as "Tuesday, September 15, 09:00 – 10:30". */
export function describeScheduleTimes(
  times: ScheduleTimes & { allDay?: boolean },
  options: { locale?: string; timeZone?: string; allDayLabel?: string } = {},
): string {
  const item = normalizeOne({ id: 'times', title: '', ...times }, options.timeZone)
  return item ? describeNormalizedTimes(item, options) : times.start
}

/** `describeScheduleTimes` for an event that is normalized already. */
export function describeNormalizedTimes(item: NormalizedScheduleEvent, options: { locale?: string; allDayLabel?: string } = {}): string {
  const { timeZone: tz } = item
  const loc = dateLocale(options.locale)
  const day = (iso: string) => formatDayHeading(iso, loc, { weekday: 'long', month: 'long' })
  if (item.allDay) {
    const days = item.startDate === item.endDate ? day(item.startDate) : `${day(item.startDate)} – ${day(item.endDate)}`
    return options.allDayLabel ? `${days}, ${options.allDayLabel}` : days
  }
  const start = formatTimeInZone(item.startEpochMs, loc, tz)
  const end = formatTimeInZone(item.endEpochMs, loc, tz)
  if (item.startEpochMs === item.endEpochMs) return `${day(item.startDate)}, ${start}`
  return item.startDate === item.lastDate
    ? `${day(item.startDate)}, ${start} – ${end}`
    : `${day(item.startDate)}, ${start} – ${day(item.endDate)}, ${end}`
}

/**
 * Returns a new event list with the target event updated. Pure helper for controlled owners.
 */
export function moveScheduleEvent<T extends ScheduleEvent>(
  events: readonly T[],
  eventId: string,
  patch: ScheduleEventPatch,
): T[] {
  return events.map(event => {
    if (event.id !== eventId) return event
    return {
      ...event,
      ...(patch.start !== undefined ? { start: patch.start } : {}),
      ...(patch.end !== undefined ? { end: patch.end } : {}),
      ...(patch.allDay !== undefined ? { allDay: patch.allDay } : {}),
      ...(patch.resourceId !== undefined ? { resourceId: patch.resourceId } : {}),
    }
  })
}
