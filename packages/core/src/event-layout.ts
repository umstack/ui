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
  toTimeZone,
  toZoned,
  today as todayInZone,
} from '@internationalized/date'
import type { CalendarDate, DayOfWeek, ZonedDateTime } from '@internationalized/date'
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
  /** Marks an event as spanning full calendar day(s). Inferred automatically for date-only `start`. */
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

export function resolveTimeZone(timeZone?: string): string {
  if (timeZone) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone })
      return timeZone
    } catch {
      // Fall through to local/UTC when an invalid zone is passed.
    }
  }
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
    const next = cursor.add({ hours: 1 })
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
    const parsedStart = parseScheduleInstant(event.start, tz)
    if (!parsedStart) continue
    seen.add(event.id)

    const parsedEnd = event.end ? parseScheduleInstant(event.end, tz) : undefined
    const allDay = event.allDay ?? (parsedStart.dateOnly && (!parsedEnd || parsedEnd.dateOnly))

    if (allDay) {
      const startDate = toCalendarDate(parsedStart.zoned)
      let endDate = parsedEnd ? toCalendarDate(parsedEnd.zoned) : startDate
      // If an all-day event was specified with a timed end at exact midnight of a later day, treat end as exclusive.
      if (parsedEnd && !parsedEnd.dateOnly && parsedEnd.zoned.hour === 0 && parsedEnd.zoned.minute === 0 && parsedEnd.zoned.second === 0 && endDate.compare(startDate) > 0) {
        endDate = endDate.subtract({ days: 1 })
      }
      if (endDate.compare(startDate) < 0) endDate = startDate
      const startZoned = toZoned(startDate, tz)
      const endZoned = toZoned(endDate.add({ days: 1 }), tz)
      normalized.push({
        event,
        id: event.id,
        allDay: true,
        startDate: startDate.toString(),
        endDate: endDate.toString(),
        startEpochMs: startZoned.toDate().getTime(),
        endEpochMs: endZoned.toDate().getTime(),
        startZoned,
        endZoned,
        timeZone: tz,
      })
    } else {
      const startZoned = parsedStart.zoned
      const startEpochMs = startZoned.toDate().getTime()
      let endZoned = parsedEnd ? parsedEnd.zoned : startZoned.add({ minutes: defaultDuration })
      let endEpochMs = endZoned.toDate().getTime()
      if (endEpochMs < startEpochMs) {
        endZoned = startZoned
        endEpochMs = startEpochMs
      }
      normalized.push({
        event,
        id: event.id,
        allDay: false,
        startDate: toCalendarDate(startZoned).toString(),
        endDate: toCalendarDate(endZoned).toString(),
        startEpochMs,
        endEpochMs,
        startZoned,
        endZoned,
        timeZone: tz,
      })
    }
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
  if (rangeDays.length === 0) return { spans: [], trackCount: 0 }
  const firstDay = rangeDays[0]!
  const lastDay = rangeDays[rangeDays.length - 1]!
  const dayIndex = new Map<string, number>()
  rangeDays.forEach((d, i) => dayIndex.set(d, i))

  const normalized = normalizeScheduleEvents(events, options).filter(item => item.allDay)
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

  const normalized = normalizeScheduleEvents(events, options).filter(item => !item.allDay)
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
      startLabel: continuesBefore ? '00:00' : formatTimeInZone(item.startEpochMs, loc, tz),
      endLabel: continuesAfter ? '24:00' : formatTimeInZone(item.endEpochMs, loc, tz),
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
    }

    const laneCount = Math.max(1, laneEnds.length)

    // Compute how many adjacent lanes each segment can expand into without colliding.
    for (const entry of placed) {
      let laneSpan = 1
      while (entry.lane + laneSpan < laneCount) {
        const targetLane = entry.lane + laneSpan
        const blocked = placed.some(other =>
          other.lane === targetLane
          && other.seg.startMinute < entry.seg.effectiveEndMinute
          && entry.seg.startMinute < other.seg.effectiveEndMinute,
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

  for (const item of normalized) {
    let lastDay = item.endDate
    // If a timed event ends at exact midnight of a later day, do not create an empty agenda entry on that day.
    if (!item.allDay && item.endEpochMs > item.startEpochMs && item.endDate > item.startDate) {
      const endBounds = getDayBounds(item.endDate, tz)
      if (item.endEpochMs === endBounds.startMs) {
        lastDay = addDaysIso(item.endDate, -1)
      }
    }
    const clampedStart = rangeStart && item.startDate < rangeStart ? rangeStart : item.startDate
    const clampedEnd = rangeEnd && lastDay > rangeEnd ? rangeEnd : lastDay
    if (clampedStart <= clampedEnd) {
      for (const day of enumerateDays(clampedStart, clampedEnd)) daySet.add(day)
    }
  }

  const sortedDays = [...daySet].sort()
  const groups: AgendaDayGroup[] = []

  for (const day of sortedDays) {
    const allDay = normalized
      .filter(item => item.allDay && item.startDate <= day && item.endDate >= day)
      .map(item => item.event)
      .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
    const timed = layoutDayEvents(events, day, { timeZone: tz, locale: loc })
    if (!options.showEmptyDays && allDay.length === 0 && timed.length === 0) continue
    groups.push({
      date: day,
      isToday: day === todayStr,
      allDay,
      timed,
    })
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
  options: { timeZone?: string; startHour?: number; endHour?: number } = {},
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

  const totalMs = Math.max(MS_PER_MINUTE, windowEndMs - windowStartMs)
  const normalized = normalizeScheduleEvents(events, { timeZone: tz })
  const byResource = new Map<string, NormalizedScheduleEvent[]>()

  for (const item of normalized) {
    const resourceId = item.event.resourceId
    if (!resourceId) continue
    if (item.endEpochMs <= windowStartMs || item.startEpochMs >= windowEndMs) continue
    const list = byResource.get(resourceId)
    if (list) list.push(item)
    else byResource.set(resourceId, [item])
  }

  const result = new Map<string, ResourceLayoutGroup>()
  for (const [resourceId, list] of byResource) {
    list.sort((a, b) =>
      a.startEpochMs - b.startEpochMs
      || (b.endEpochMs - b.startEpochMs) - (a.endEpochMs - a.startEpochMs)
      || a.id.localeCompare(b.id),
    )

    const laneEnds: number[] = []
    const items: ResourceLaneItem[] = []
    let hasConflict = false

    for (const item of list) {
      const conflict = list.some(other =>
        other.id !== item.id
        && item.startEpochMs < other.endEpochMs
        && other.startEpochMs < item.endEpochMs,
      )
      if (conflict) hasConflict = true

      let lane = -1
      for (let i = 0; i < laneEnds.length; i++) {
        if (laneEnds[i]! <= item.startEpochMs) {
          lane = i
          laneEnds[i] = Math.max(item.endEpochMs, item.startEpochMs + MS_PER_MINUTE)
          break
        }
      }
      if (lane === -1) {
        lane = laneEnds.length
        laneEnds.push(Math.max(item.endEpochMs, item.startEpochMs + MS_PER_MINUTE))
      }

      const clampedStart = Math.max(windowStartMs, item.startEpochMs)
      const clampedEnd = Math.min(windowEndMs, Math.max(item.endEpochMs, clampedStart + MS_PER_MINUTE))
      const startPercent = Number((((clampedStart - windowStartMs) / totalMs) * 100).toFixed(4))
      const endPercent = Number((((clampedEnd - windowStartMs) / totalMs) * 100).toFixed(4))

      items.push({
        event: item.event,
        id: item.id,
        resourceId,
        startEpochMs: item.startEpochMs,
        endEpochMs: item.endEpochMs,
        startPercent,
        endPercent,
        continuesBefore: item.startEpochMs < windowStartMs,
        continuesAfter: item.endEpochMs > windowEndMs,
        lane,
        laneCount: 1,
        conflict,
      })
    }

    const laneCount = Math.max(1, laneEnds.length)
    for (const entry of items) entry.laneCount = laneCount
    result.set(resourceId, { items, laneCount, hasConflict })
  }

  return result
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatZonedLocal(zoned: ZonedDateTime): string {
  return `${zoned.year}-${pad2(zoned.month)}-${pad2(zoned.day)}T${pad2(zoned.hour)}:${pad2(zoned.minute)}`
}

/**
 * Shifts an ISO date or datetime string by `deltaDays` and `deltaMinutes`,
 * preserving date-only vs timed format and handling DST transitions and month ends.
 */
export function shiftScheduleDate(
  value: string,
  deltaDays: number,
  deltaMinutes = 0,
  timeZone?: string,
): string {
  const tz = resolveTimeZone(timeZone)
  const parsed = parseScheduleInstant(value, tz)
  if (!parsed) return value
  if (parsed.dateOnly && deltaMinutes === 0) {
    return toCalendarDate(parsed.zoned).add({ days: deltaDays }).toString()
  }
  const shifted = parsed.zoned.add({ days: deltaDays, minutes: deltaMinutes })
  if (value.includes('[')) return shifted.toString()
  if (OFFSET_OR_Z_PATTERN.test(value)) return shifted.toAbsoluteString()
  return formatZonedLocal(shifted)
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
