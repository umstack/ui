// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addDaysIso,
  buildMonthGrid,
  buildWeekDays,
  getDayBounds,
  getDayHourSlots,
  groupEventsByDay,
  layoutAllDayEvents,
  layoutDayEvents,
  layoutResourceAllocations,
  moveScheduleEvent,
  normalizeScheduleEvents,
  shiftScheduleDate,
} from '../event-layout.js'
import type { ScheduleEvent } from '../event-layout.js'

describe('event-layout', () => {
  describe('DST clock changes', () => {
    it('handles spring-forward 23-hour day in Europe/Kyiv (2026-03-29 skips 03:00)', () => {
      const bounds = getDayBounds('2026-03-29', 'Europe/Kyiv')
      expect(bounds.durationMinutes).toBe(23 * 60)

      const slots = getDayHourSlots('2026-03-29', { timeZone: 'Europe/Kyiv', locale: 'uk-UA' })
      expect(slots).toHaveLength(23)
      expect(slots.map(s => s.hour)).not.toContain(3)
      expect(slots.some(s => s.isRepeated)).toBe(false)

      const events: ScheduleEvent[] = [
        { id: 'across-dst', title: 'Нічне оновлення', start: '2026-03-29T02:00', end: '2026-03-29T05:00' },
      ]
      const laidOut = layoutDayEvents(events, '2026-03-29', { timeZone: 'Europe/Kyiv', locale: 'uk-UA' })
      expect(laidOut).toHaveLength(1)
      // 02:00 -> 05:00 across spring-forward is only 2 elapsed hours (120 minutes).
      expect(laidOut[0]!.startMinute).toBe(120)
      expect(laidOut[0]!.endMinute).toBe(240)
      expect(laidOut[0]!.dayDurationMinutes).toBe(1380)
    })

    it('handles fall-back 25-hour day in Europe/Kyiv (2026-10-25 repeats 03:00)', () => {
      const bounds = getDayBounds('2026-10-25', 'Europe/Kyiv')
      expect(bounds.durationMinutes).toBe(25 * 60)

      const slots = getDayHourSlots('2026-10-25', { timeZone: 'Europe/Kyiv', locale: 'uk-UA' })
      expect(slots).toHaveLength(25)
      const repeated = slots.filter(s => s.isRepeated)
      expect(repeated).toHaveLength(1)
      expect(repeated[0]!.hour).toBe(3)

      const events: ScheduleEvent[] = [
        { id: 'fallback-span', title: 'Чергування', start: '2026-10-25T02:00:00+03:00[Europe/Kyiv]', end: '2026-10-25T05:00:00+02:00[Europe/Kyiv]' },
      ]
      const laidOut = layoutDayEvents(events, '2026-10-25', { timeZone: 'Europe/Kyiv', locale: 'uk-UA' })
      expect(laidOut).toHaveLength(1)
      // 02:00+03:00 to 05:00+02:00 is 4 elapsed hours (240 minutes).
      expect(laidOut[0]!.startMinute).toBe(120)
      expect(laidOut[0]!.endMinute).toBe(360)
      expect(laidOut[0]!.dayDurationMinutes).toBe(1500)
    })

    it('handles America/New_York spring-forward (2026-03-08) and fall-back (2026-11-01)', () => {
      expect(getDayBounds('2026-03-08', 'America/New_York').durationMinutes).toBe(1380)
      expect(getDayBounds('2026-11-01', 'America/New_York').durationMinutes).toBe(1500)
      expect(getDayHourSlots('2026-03-08', { timeZone: 'America/New_York' }).map(s => s.hour)).not.toContain(2)
      expect(getDayHourSlots('2026-11-01', { timeZone: 'America/New_York' }).filter(s => s.isRepeated).map(s => s.hour)).toEqual([1])
    })

    it('shifts dates cleanly across DST boundaries without losing wall-clock day', () => {
      expect(shiftScheduleDate('2026-03-28T09:30', 1, 0, 'Europe/Kyiv')).toBe('2026-03-29T09:30')
      expect(shiftScheduleDate('2026-10-24T09:30', 1, 0, 'Europe/Kyiv')).toBe('2026-10-25T09:30')
      expect(shiftScheduleDate('2026-03-29T02:30', 0, 60, 'Europe/Kyiv')).toBe('2026-03-29T04:30')
    })
  })

  describe('week starts and month ends', () => {
    it('honors Monday, Sunday, and Saturday week starts', () => {
      // 2026-09-16 is a Wednesday.
      expect(buildWeekDays('2026-09-16', { firstDayOfWeek: 'mon' })).toEqual([
        '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18', '2026-09-19', '2026-09-20',
      ])
      expect(buildWeekDays('2026-09-16', { firstDayOfWeek: 'sun' })).toEqual([
        '2026-09-13', '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18', '2026-09-19',
      ])
      expect(buildWeekDays('2026-09-16', { firstDayOfWeek: 'sat' })).toEqual([
        '2026-09-12', '2026-09-13', '2026-09-14', '2026-09-15', '2026-09-16', '2026-09-17', '2026-09-18',
      ])
    })

    it('handles leap-year February, 30/31-day months, and Dec->Jan year boundary', () => {
      const leapFeb = buildMonthGrid('2024-02-15', { firstDayOfWeek: 'mon' })
      const leapDays = leapFeb.flat().filter(d => d.inCurrentMonth)
      expect(leapDays).toHaveLength(29)
      expect(leapDays[leapDays.length - 1]!.date).toBe('2024-02-29')

      const commonFeb = buildMonthGrid('2026-02-15', { firstDayOfWeek: 'mon' })
      expect(commonFeb.flat().filter(d => d.inCurrentMonth)).toHaveLength(28)

      const dec2026 = buildMonthGrid('2026-12-31', { firstDayOfWeek: 'mon', today: '2026-12-31' })
      const lastRow = dec2026[dec2026.length - 1]!
      expect(lastRow.some(d => d.date === '2026-12-31' && d.inCurrentMonth && d.isToday)).toBe(true)
      expect(lastRow[lastRow.length - 1]!.date).toBe('2027-01-03')
      expect(lastRow[lastRow.length - 1]!.inCurrentMonth).toBe(false)

      expect(addDaysIso('2024-02-28', 1)).toBe('2024-02-29')
      expect(addDaysIso('2026-02-28', 1)).toBe('2026-03-01')
      expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
      expect(shiftScheduleDate('2026-01-31', 1, 0, 'UTC')).toBe('2026-02-01')
    })
  })

  describe('overlapping events', () => {
    it('packs overlapping clusters into side-by-side lanes and lets non-colliding events expand', () => {
      const events: ScheduleEvent[] = [
        { id: 'a', title: 'Лекція з алгебри', start: '2026-09-15T09:00', end: '2026-09-15T11:00' },
        { id: 'b', title: 'Семінар', start: '2026-09-15T09:30', end: '2026-09-15T10:30' },
        { id: 'c', title: 'Консультація', start: '2026-09-15T10:00', end: '2026-09-15T11:30' },
        { id: 'd', title: 'Після обіду', start: '2026-09-15T13:00', end: '2026-09-15T14:00' },
      ]
      const segments = layoutDayEvents(events, '2026-09-15', { timeZone: 'Europe/Kyiv', locale: 'uk-UA' })
      expect(segments).toHaveLength(4)

      const byId = new Map(segments.map(s => [s.id, s]))
      expect(byId.get('a')!.laneCount).toBe(3)
      expect(byId.get('b')!.laneCount).toBe(3)
      expect(byId.get('c')!.laneCount).toBe(3)
      expect(new Set([byId.get('a')!.lane, byId.get('b')!.lane, byId.get('c')!.lane]).size).toBe(3)
      // Event D is in its own cluster: 1 lane, full width.
      expect(byId.get('d')!.lane).toBe(0)
      expect(byId.get('d')!.laneCount).toBe(1)
      expect(byId.get('d')!.clusterId).not.toBe(byId.get('a')!.clusterId)
    })

    it('handles 120 overlapping events deterministically without crashing', () => {
      const many: ScheduleEvent[] = Array.from({ length: 120 }, (_, i) => ({
        id: `e-${i}`,
        title: `Event ${i}`,
        start: `2026-09-15T${String(8 + (i % 6)).padStart(2, '0')}:00`,
        end: `2026-09-15T${String(9 + (i % 6)).padStart(2, '0')}:30`,
      }))
      const segments = layoutDayEvents(many, '2026-09-15', { timeZone: 'UTC' })
      expect(segments).toHaveLength(120)
      for (const seg of segments) {
        expect(seg.lane).toBeGreaterThanOrEqual(0)
        expect(seg.lane).toBeLessThan(seg.laneCount)
      }
    })
  })

  describe('overnight and multi-day events', () => {
    it('splits overnight timed events across days without ghosting exact-midnight endings', () => {
      const events: ScheduleEvent[] = [
        { id: 'overnight', title: 'Нічний хакатон', start: '2026-09-15T22:00', end: '2026-09-16T03:00' },
        { id: 'exact-midnight', title: 'Вечірня зміна', start: '2026-09-15T20:00', end: '2026-09-16T00:00' },
      ]
      const day1 = layoutDayEvents(events, '2026-09-15', { timeZone: 'Europe/Kyiv' })
      const day2 = layoutDayEvents(events, '2026-09-16', { timeZone: 'Europe/Kyiv' })

      const o1 = day1.find(s => s.id === 'overnight')!
      expect(o1.startMinute).toBe(22 * 60)
      expect(o1.endMinute).toBe(24 * 60)
      expect(o1.continuesBefore).toBe(false)
      expect(o1.continuesAfter).toBe(true)

      const m1 = day1.find(s => s.id === 'exact-midnight')!
      expect(m1.continuesAfter).toBe(false)

      // Only the true overnight event should appear on day 2; exact-midnight does NOT bleed.
      expect(day2.map(s => s.id)).toEqual(['overnight'])
      expect(day2[0]!.startMinute).toBe(0)
      expect(day2[0]!.endMinute).toBe(3 * 60)
      expect(day2[0]!.continuesBefore).toBe(true)
      expect(day2[0]!.continuesAfter).toBe(false)
    })

    it('packs multi-day all-day events into non-overlapping tracks and clips to the visible week', () => {
      const week = buildWeekDays('2026-09-16', { firstDayOfWeek: 'mon' })
      const events: ScheduleEvent[] = [
        { id: 'conf', title: 'Осіння конференція', start: '2026-09-12', end: '2026-09-16', allDay: true },
        { id: 'sprint', title: 'Тиждень проєктів', start: '2026-09-15', end: '2026-09-22', allDay: true },
        { id: 'holiday', title: 'День відкритих дверей', start: '2026-09-17', allDay: true },
      ]
      const { spans, trackCount } = layoutAllDayEvents(events, week, { timeZone: 'Europe/Kyiv' })
      expect(trackCount).toBe(2)

      const conf = spans.find(s => s.id === 'conf')!
      expect(conf).toMatchObject({ startColumn: 0, span: 3, continuesBefore: true, continuesAfter: false, track: 0 })

      const sprint = spans.find(s => s.id === 'sprint')!
      expect(sprint).toMatchObject({ startColumn: 1, span: 6, continuesBefore: false, continuesAfter: true, track: 1 })

      // Holiday starts on column 3, right after conf ends at column 3, so it reuses track 0!
      const holiday = spans.find(s => s.id === 'holiday')!
      expect(holiday).toMatchObject({ startColumn: 3, span: 1, track: 0 })
    })
  })

  describe('agenda grouping, resource layout, and edge cases', () => {
    it('groups all-day first and splits multi-day events in Agenda groups', () => {
      const events: ScheduleEvent[] = [
        { id: 't1', title: 'Залік', start: '2026-09-15T10:00', end: '2026-09-15T11:30' },
        { id: 'a1', title: 'Реєстрація', start: '2026-09-15', end: '2026-09-16', allDay: true },
        { id: 'over', title: 'Моніторинг', start: '2026-09-15T23:00', end: '2026-09-16T01:00' },
      ]
      const groups = groupEventsByDay(events, { timeZone: 'UTC', today: '2026-09-15' })
      expect(groups.map(g => g.date)).toEqual(['2026-09-15', '2026-09-16'])
      expect(groups[0]!.isToday).toBe(true)
      expect(groups[0]!.allDay.map(e => e.id)).toEqual(['a1'])
      expect(groups[0]!.timed.map(s => s.id)).toEqual(['t1', 'over'])
      expect(groups[1]!.allDay.map(e => e.id)).toEqual(['a1'])
      expect(groups[1]!.timed.map(s => s.id)).toEqual(['over'])
    })

    it('detects resource double-booking conflicts and stacks lanes per resource', () => {
      const events: ScheduleEvent[] = [
        { id: 'r1', resourceId: 'aud-101', title: 'Алгебра', start: '2026-09-15T09:00', end: '2026-09-15T11:00' },
        { id: 'r2', resourceId: 'aud-101', title: 'Фізика', start: '2026-09-15T10:00', end: '2026-09-15T12:00' },
        { id: 'r3', resourceId: 'aud-102', title: 'Хімія', start: '2026-09-15T09:00', end: '2026-09-15T10:30' },
      ]
      const layout = layoutResourceAllocations(events, '2026-09-15', '2026-09-15', { timeZone: 'UTC', startHour: 8, endHour: 18 })
      const room101 = layout.get('aud-101')!
      expect(room101.hasConflict).toBe(true)
      expect(room101.laneCount).toBe(2)
      expect(room101.items.every(i => i.conflict)).toBe(true)

      const room102 = layout.get('aud-102')!
      expect(room102.hasConflict).toBe(false)
      expect(room102.laneCount).toBe(1)
      expect(room102.items[0]!.conflict).toBe(false)
    })

    it('gracefully handles empty input, invalid dates, duplicates, and inverted start > end', () => {
      expect(normalizeScheduleEvents([])).toEqual([])
      const normalized = normalizeScheduleEvents([
        { id: 'bad', title: 'Broken', start: 'not-a-date' },
        { id: 'inv', title: 'Inverted', start: '2026-09-15T14:00', end: '2026-09-15T12:00' },
        { id: 'inv', title: 'Duplicate ignored', start: '2026-09-15T08:00' },
      ], { timeZone: 'UTC' })
      expect(normalized).toHaveLength(1)
      expect(normalized[0]!.event.title).toBe('Inverted')
      expect(normalized[0]!.endEpochMs).toBe(normalized[0]!.startEpochMs)

      const moved = moveScheduleEvent(
        [{ id: 'x', title: 'Task', start: '2026-09-15T09:00', end: '2026-09-15T10:00', resourceId: 'a' }],
        'x',
        { start: '2026-09-16T10:00', end: '2026-09-16T11:00', resourceId: 'b' },
      )
      expect(moved[0]).toMatchObject({ start: '2026-09-16T10:00', end: '2026-09-16T11:00', resourceId: 'b' })
    })
  })
})
