import { describe, expect, it } from 'vitest'
import { CalendarState } from '../calendar.js'
import {
  addIsoWeeks,
  addYearMonths,
  compareIsoWeeks,
  compareYearMonth,
  dateToIsoWeek,
  formatYearMonth,
  isoWeekDates,
  isoWeeksInYear,
  isoWeekStart,
  normalizeDateList,
  parseIsoWeek,
  parseYearMonth,
} from '../date.js'
import {
  formatDurationText,
  formatIsoDuration,
  parseDurationText,
  parseIsoDuration,
  splitDurationMinutes,
} from '../duration.js'
import { DurationFieldState } from '../duration-field.js'
import { MonthPickerState } from '../month-picker.js'
import {
  formatRepeatRule,
  nextRepeatOccurrences,
  parseRepeatRule,
  RepeatRuleState,
  serializeRepeatRule,
} from '../repeat-rule.js'
import { WeekPickerState } from '../week-picker.js'
import {
  copyWorkingHoursDay,
  defaultWorkingHours,
  isOvernightShift,
  orderedWeekdays,
  validateWorkingHours,
  WorkingHoursState,
} from '../working-hours.js'

describe('plain date helpers: year-month and ISO weeks', () => {
  it('parses, compares, and steps YYYY-MM values across year boundaries', () => {
    expect(parseYearMonth('2026-09')).toEqual({ year: 2026, month: 9 })
    expect(parseYearMonth('2024-02-29')).toEqual({ year: 2024, month: 2 })
    expect(parseYearMonth('2026-13')).toBeUndefined()
    expect(parseYearMonth('2026-00')).toBeUndefined()
    expect(formatYearMonth(99, 2)).toBe('0099-02')
    expect(compareYearMonth('2025-12', '2026-01')).toBe(-1)
    expect(addYearMonths('2026-12', 1)).toBe('2027-01')
    expect(addYearMonths('2026-01', -1)).toBe('2025-12')
  })

  it('handles ISO week 53 and week 1 year boundaries and leap years without UTC shifts', () => {
    expect(isoWeeksInYear(2020)).toBe(53)
    expect(isoWeeksInYear(2021)).toBe(52)
    expect(isoWeeksInYear(2025)).toBe(52)
    expect(isoWeeksInYear(2026)).toBe(53)
    expect(isoWeeksInYear(2027)).toBe(52)

    expect(parseIsoWeek('2025-W53')).toBeUndefined()
    expect(parseIsoWeek('2026-W53')).toEqual({ isoYear: 2026, week: 53, value: '2026-W53' })

    // 2020-W53 spans 2020-12-28..2021-01-03; 2021-W01 starts 2021-01-04
    expect(dateToIsoWeek('2020-12-31')?.value).toBe('2020-W53')
    expect(dateToIsoWeek('2021-01-01')?.value).toBe('2020-W53')
    expect(dateToIsoWeek('2021-01-03')?.value).toBe('2020-W53')
    expect(dateToIsoWeek('2021-01-04')?.value).toBe('2021-W01')

    // 2026 starts on Thursday: 2026-W01 starts 2025-12-29; 2026-W53 ends 2027-01-03
    expect(dateToIsoWeek('2025-12-28')?.value).toBe('2025-W52')
    expect(dateToIsoWeek('2025-12-29')?.value).toBe('2026-W01')
    expect(dateToIsoWeek('2026-01-01')?.value).toBe('2026-W01')
    expect(dateToIsoWeek('2026-12-28')?.value).toBe('2026-W53')
    expect(dateToIsoWeek('2027-01-03')?.value).toBe('2026-W53')
    expect(dateToIsoWeek('2027-01-04')?.value).toBe('2027-W01')

    expect(isoWeekStart(2026, 1)?.toString()).toBe('2025-12-29')
    expect(isoWeekDates(2026, 53).map(d => d.toString())).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ])
    expect(addIsoWeeks('2026-W53', 1)).toBe('2027-W01')
    expect(addIsoWeeks('2026-W01', -1)).toBe('2025-W52')
    expect(compareIsoWeeks('2025-W52', '2026-W01')).toBe(-1)

    // Leap day 2024-02-29 and Europe/Kyiv DST dates 2026-03-29 & 2026-10-25
    expect(dateToIsoWeek('2024-02-29')?.value).toBe('2024-W09')
    expect(isoWeekDates(2026, 13).map(d => d.toString())).toContain('2026-03-29')
    expect(isoWeekDates(2026, 43).map(d => d.toString())).toContain('2026-10-25')
  })

  it('normalizes, deduplicates, and sorts date lists', () => {
    expect(normalizeDateList(['2026-03-31', '2024-02-29', '2026-03-31', 'invalid', '2026-03-29']))
      .toEqual(['2024-02-29', '2026-03-29', '2026-03-31'])
  })
})

describe('CalendarState multiple selection (505)', () => {
  it('toggles multiple separate dates, keeps them sorted, and respects bounds, unavailable dates, and maxSelected', () => {
    const state = new CalendarState({
      selectionMode: 'multiple',
      defaultValues: ['2026-03-29', '2026-03-15'],
      min: '2026-03-10',
      max: '2026-03-31',
      unavailableDates: ['2026-03-20'],
      maxSelected: 3,
      locale: 'uk-UA',
    })
    expect(state.values).toEqual(['2026-03-15', '2026-03-29'])
    // Blocked dates return undefined
    expect(state.toggle('2026-03-20')).toBeUndefined()
    expect(state.toggle('2026-03-09')).toBeUndefined()
    expect(state.toggle('2026-04-01')).toBeUndefined()
    // Add third date (hits maxSelected)
    expect(state.toggle('2026-03-31')).toEqual(['2026-03-15', '2026-03-29', '2026-03-31'])
    // Adding fourth is blocked by maxSelected
    expect(state.toggle('2026-03-18')).toBeUndefined()
    // Deselecting an existing date succeeds
    expect(state.toggle('2026-03-29')).toEqual(['2026-03-15', '2026-03-31'])
    const selectedCells = state.months[0]!.weeks.flat().filter(cell => cell.selected).map(cell => cell.value)
    expect(selectedCells).toEqual(['2026-03-15', '2026-03-31'])
  })

  it('preserves controlled values until owner updates them', () => {
    const options = { selectionMode: 'multiple' as const, values: ['2024-02-29'], locale: 'en-US' }
    const state = new CalendarState(options)
    expect(state.toggle('2024-02-28')).toEqual(['2024-02-28', '2024-02-29'])
    expect(state.values).toEqual(['2024-02-29'])
    state.sync({ ...options, values: ['2024-02-28', '2024-02-29'] })
    expect(state.values).toEqual(['2024-02-28', '2024-02-29'])
  })
})

describe('MonthPickerState (504)', () => {
  it('navigates months with keyboard including RTL, respects bounds and unavailable months', () => {
    const state = new MonthPickerState('mp', {
      defaultValue: '2026-01',
      min: '2025-11',
      max: '2026-04',
      unavailableMonths: ['2026-02'],
      locale: 'en-US',
      clearable: true,
    })
    expect(state.view.rows).toHaveLength(4)
    expect(state.view.rows[0]).toHaveLength(3)
    expect(state.select('2026-02')).toBeUndefined()
    expect(state.select('2026-05')).toBeUndefined()
    expect(state.key('ArrowLeft')).toBe(true)
    expect(state.focusedValue).toBe('2025-12')
    expect(state.year).toBe(2025)
    // RTL reverses horizontal arrows
    expect(state.key('ArrowLeft', true)).toBe(true)
    expect(state.focusedValue).toBe('2026-01')
    expect(state.key('ArrowDown')).toBe(true)
    expect(state.focusedValue).toBe('2026-04')
    // Clamps at max
    expect(state.key('ArrowRight')).toBe(true)
    expect(state.focusedValue).toBe('2026-04')
    expect(state.select('2026-03')).toBe('2026-03')
    expect(state.clear()).toBe('')
    expect(state.value).toBe('')
  })
})

describe('WeekPickerState (525)', () => {
  it('marks exact ISO weeks across year change and DST, also in a Sunday-first grid', () => {
    const us = new WeekPickerState('wp-us', { defaultValue: '2026-W01', locale: 'en-US', firstDayOfWeek: 'sun' })
    expect(us.view.weekdays[0]!.long).toBe('Sunday')
    expect(us.value).toBe('2026-W01')
    // Selected week highlights Mon 2025-12-29 .. Sun 2026-01-04
    const usSelectedDates = us.view.rows.flatMap(row => row.days).filter(day => day.selected).map(day => day.date)
    expect(usSelectedDates).toEqual(['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'])

    const uk = new WeekPickerState('wp-uk', { defaultValue: '2026-W53', locale: 'uk-UA', min: '2026-W50', max: '2027-W02', unavailableWeeks: ['2027-W01'] })
    expect(uk.view.weekdays[0]!.long).toBe('понеділок')
    expect(uk.selectWeek('2027-W01')).toBeUndefined()
    expect(uk.selectWeek('2027-W03')).toBeUndefined()
    expect(uk.selectWeek('2027-W02')).toBe('2027-W02')
  })

  it('handles both Europe/Kyiv clock-change weeks without skipping or repeating days', () => {
    const spring = new WeekPickerState('wp-spring', { defaultFocusedValue: '2026-03-29', locale: 'uk-UA' })
    const springDays = spring.view.rows.flatMap(r => r.days).filter(d => !d.outside).map(d => d.date)
    expect(springDays).toHaveLength(31)
    expect(springDays).toContain('2026-03-29')

    const autumn = new WeekPickerState('wp-autumn', { defaultFocusedValue: '2026-10-25', locale: 'uk-UA' })
    const autumnDays = autumn.view.rows.flatMap(r => r.days).filter(d => !d.outside).map(d => d.date)
    expect(autumnDays).toHaveLength(31)
    expect(autumnDays).toContain('2026-10-25')
  })
})

describe('Duration helpers and DurationFieldState (506)', () => {
  it('converts between ISO 8601 durations, minutes, and text formats', () => {
    expect(parseIsoDuration('PT1H30M')).toBe(90)
    expect(parseIsoDuration('PT0M')).toBe(0)
    expect(parseIsoDuration('P1DT2H15M')).toBe(1575)
    expect(parseIsoDuration('PT')).toBeUndefined()
    expect(parseIsoDuration('-PT5M')).toBeUndefined()
    expect(formatIsoDuration(0)).toBe('PT0M')
    expect(formatIsoDuration(45)).toBe('PT45M')
    expect(formatIsoDuration(120)).toBe('PT2H')
    expect(formatIsoDuration(90)).toBe('PT1H30M')
    expect(splitDurationMinutes(135)).toEqual({ hours: 2, minutes: 15 })
    expect(parseDurationText('1:45')).toBe(105)
    expect(parseDurationText('2h 15m')).toBe(135)
    expect(parseDurationText('1 год 30 хв')).toBe(90)
    expect(formatDurationText(90, 'год', 'хв')).toBe('1год 30хв')
  })

  it('carries over minutes, validates min/max/allowZero, and syncs ISO + minutes', () => {
    const state = new DurationFieldState('df', { defaultValue: 'PT1H', min: 'PT15M', max: 'PT3H', step: 15 })
    expect(state.value).toBe('PT1H')
    expect(state.minutes).toBe(60)
    expect(state.stepPart('minutes', -1)).toEqual({ changed: true, value: 'PT45M', minutes: 45 })
    expect(state.inputPart('minutes', '90')).toEqual({ changed: true, value: 'PT1H30M', minutes: 90 })
    state.commit()
    expect([state.view.hoursText, state.view.minutesPartText]).toEqual(['1', '30'])
    state.inputPart('hours', '4')
    state.showValidation()
    expect(state.view.error).toContain('3h')
    state.sync({ defaultValue: 'PT0M', allowZero: false })
    const zeroState = new DurationFieldState('df2', { defaultMinutes: 0, allowZero: false })
    zeroState.showValidation()
    expect(zeroState.view.error).toContain('greater than zero')
  })
})

describe('WorkingHoursState (507)', () => {
  it('supports breaks, closed days, copy to other days, overnight shifts, and detects overlaps', () => {
    const schedule = defaultWorkingHours()
    expect(orderedWeekdays('en-US')[0]).toBe('sun')
    expect(orderedWeekdays('uk-UA')[0]).toBe('mon')
    expect(validateWorkingHours(schedule)).toEqual([])

    // Same-day overlap
    const overlap = defaultWorkingHours()
    overlap.mon.shifts = [{ start: '09:00', end: '13:00' }, { start: '12:30', end: '17:00' }]
    expect(validateWorkingHours(overlap).some(issue => issue.kind === 'overlap' && issue.day === 'mon')).toBe(true)

    // Overnight shift without overlap (Mon 22:00-06:00, Tue 08:00-17:00)
    const overnightOk = defaultWorkingHours()
    overnightOk.mon.shifts = [{ start: '22:00', end: '06:00' }]
    overnightOk.tue.shifts = [{ start: '08:00', end: '17:00' }]
    expect(isOvernightShift(overnightOk.mon.shifts[0]!)).toBe(true)
    expect(validateWorkingHours(overnightOk)).toEqual([])

    // Overnight shift overlapping next day (Mon 22:00-06:00, Tue 05:00-12:00)
    const overnightBad = defaultWorkingHours()
    overnightBad.mon.shifts = [{ start: '22:00', end: '06:00' }]
    overnightBad.tue.shifts = [{ start: '05:00', end: '12:00' }]
    expect(validateWorkingHours(overnightBad).some(issue => issue.kind === 'overnight-overlap')).toBe(true)

    // Sunday overnight wrapping into Monday
    const wrapBad = defaultWorkingHours()
    wrapBad.sun = { closed: false, shifts: [{ start: '22:00', end: '10:00' }] }
    expect(validateWorkingHours(wrapBad).some(issue => issue.kind === 'overnight-overlap' && issue.day === 'mon')).toBe(true)

    // Overnight disallowed
    expect(validateWorkingHours(overnightOk, { allowOvernight: false }).some(issue => issue.kind === 'overnight-disallowed')).toBe(true)

    // Copy day
    const state = new WorkingHoursState('wh', { locale: 'en-US' })
    state.addBreak('mon')
    expect(state.schedule.mon.shifts).toHaveLength(2)
    expect(state.view.days.find(d => d.day === 'mon')!.shifts[0]!.breakAfter).toContain('Break')
    const copied = copyWorkingHoursDay(state.schedule, 'mon', ['tue', 'wed'])
    expect(copied.tue.shifts).toEqual(state.schedule.mon.shifts)
    expect(copied.wed.shifts).toEqual(state.schedule.mon.shifts)
  })
})

describe('RepeatRule helpers and RepeatRuleState (508)', () => {
  it('parses, serializes, and generates next 5 dates for every second Monday until a date', () => {
    const rrule = 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260301'
    const spec = parseRepeatRule(rrule)!
    expect(spec).toMatchObject({ freq: 'WEEKLY', interval: 2, byDay: ['MO'], endMode: 'until', until: '2026-03-01' })
    expect(serializeRepeatRule(spec)).toBe(rrule)
    expect(nextRepeatOccurrences(rrule, '2026-01-05', 5)).toEqual([
      '2026-01-05', '2026-01-19', '2026-02-02', '2026-02-16',
    ])
    expect(formatRepeatRule(rrule, 'en-US')).toMatch(/Every 2 weeks on Monday, until/)
    expect(formatRepeatRule(rrule, 'uk-UA')).toMatch(/Кожні 2 тижні у понеділок, до .+ включно/)
  })

  it('handles month ends, leap years, never-ending rules, impossible dates, and Europe/Kyiv clock changes', () => {
    // Month end day 31 skips shorter months
    expect(nextRepeatOccurrences('FREQ=MONTHLY;BYMONTHDAY=31', '2026-01-31', 5)).toEqual([
      '2026-01-31', '2026-03-31', '2026-05-31', '2026-07-31', '2026-08-31',
    ])
    // Last day of month includes Feb 29 in leap year 2024
    expect(nextRepeatOccurrences('FREQ=MONTHLY;BYMONTHDAY=-1', '2024-01-31', 5)).toEqual([
      '2024-01-31', '2024-02-29', '2024-03-31', '2024-04-30', '2024-05-31',
    ])
    // Leap year Feb 29 yearly
    expect(nextRepeatOccurrences('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', '2024-02-29', 5)).toEqual([
      '2024-02-29', '2028-02-29', '2032-02-29', '2036-02-29', '2040-02-29',
    ])
    // Impossible Feb 30 terminates safely with empty preview
    expect(nextRepeatOccurrences('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30', '2024-02-01', 5)).toEqual([])
    // Never-ending daily rule across Europe/Kyiv spring forward (2026-03-29) and fall back (2026-10-25)
    expect(nextRepeatOccurrences('FREQ=DAILY', '2026-03-27', 5)).toEqual([
      '2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31',
    ])
    expect(nextRepeatOccurrences('FREQ=DAILY', '2026-10-23', 5)).toEqual([
      '2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27',
    ])
    // Rejects invalid RRULEs (both COUNT and UNTIL, unsupported FREQ)
    expect(parseRepeatRule('FREQ=DAILY;COUNT=5;UNTIL=20261231')).toBeUndefined()
    expect(parseRepeatRule('FREQ=SECONDLY')).toBeUndefined()
  })

  it('flags unavailable preview dates and validates until bounds', () => {
    const state = new RepeatRuleState('rr', {
      defaultValue: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;UNTIL=20260201',
      startDate: '2026-01-05',
      max: '2026-06-01',
      unavailableDates: ['2026-01-19'],
      locale: 'en-US',
    })
    expect(state.view.preview.map(item => [item.value, item.unavailable])).toEqual([
      ['2026-01-05', false],
      ['2026-01-19', true],
    ])
    state.updateSpec({ endMode: 'until', until: '2026-01-01' })
    expect(state.view.error).toContain('on or after')
    state.updateSpec({ endMode: 'until', until: '2026-07-01' })
    expect(state.view.error).toContain('allowed range')
  })
})
