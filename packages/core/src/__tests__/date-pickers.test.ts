import { describe, expect, it } from 'vitest'
import { CalendarState } from '../calendar.js'
import { dateToIsoWeek } from '../date.js'
import { MonthPickerState } from '../month-picker.js'
import { WeekPickerState } from '../week-picker.js'

const cells = (state: WeekPickerState) => state.view.rows.flatMap(row => row.days)

describe('WeekPickerState', () => {
  it('shows one ISO week per row in every locale, so a marked row is the value', () => {
    for (const locale of ['en-US', 'uk-UA', 'ar-EG']) {
      for (const value of ['2020-W53', '2021-W01', '2025-W52', '2026-W01', '2026-W53', '2027-W01']) {
        const { view } = new WeekPickerState('wp', { locale, defaultValue: value })
        for (const row of view.rows) expect(new Set(row.days.map(day => day.week)), `${locale} ${value}`).toEqual(new Set([row.week]))
        expect(view.rows.filter(row => row.selected).map(row => row.week)).toEqual([value])
        expect(view.rows.find(row => row.selected)!.days.every(day => day.selected)).toBe(true)
      }
    }
  })

  it('gives every date of a Sunday-first grid its own ISO week', () => {
    const state = new WeekPickerState('wp', { locale: 'en-US', firstDayOfWeek: 'sun', defaultFocusedValue: '2026-01-04' })
    expect(state.view.weekdays[0]!.long).toBe('Sunday')
    for (const day of cells(state)) expect(day.week).toBe(dateToIsoWeek(day.date)!.value)
    // Sunday 4 January is the last day of the first week.
    expect(state.selectWeek(cells(state).find(day => day.date === '2026-01-04')!.week, '2026-01-04')).toBe('2026-W01')
    expect(cells(state).filter(day => day.selected).map(day => day.date).at(-1)).toBe('2026-01-04')
  })

  it('stays on the month in view when a week number is chosen', () => {
    const state = new WeekPickerState('wp', { locale: 'en-US', defaultFocusedValue: '2026-01-20' })
    state.selectWeek('2026-W01')
    expect([state.view.title, state.focusedValue]).toEqual(['January 2026', '2026-01-01'])
  })

  it('stays on the clicked day when a controlled owner accepts it', () => {
    const options = { locale: 'en-US', value: '2026-W13' }
    const state = new WeekPickerState('wp', options)
    expect(state.view.title).toBe('March 2026')
    // Monday 30 March, in a week whose Thursday is in April.
    state.selectWeek('2026-W14', '2026-03-30')
    state.sync({ ...options, value: '2026-W14' })
    expect([state.value, state.focusedValue, state.view.title]).toEqual(['2026-W14', '2026-03-30', 'March 2026'])
    state.sync({ ...options, value: '2026-W40' })
    expect(state.view.title).toBe('October 2026')
  })
})

describe('today', () => {
  it('is marked only after the picker is connected, or when the owner names it', () => {
    const month = new MonthPickerState('mp', { locale: 'en-US' })
    const week = new WeekPickerState('wp', { locale: 'en-US' })
    const marks = () => [month.view.rows.flat().filter(cell => cell.current).length, cells(week).filter(day => day.today).length]
    expect(marks()).toEqual([0, 0])
    month.connected = week.connected = true
    expect(marks()).toEqual([1, 1])
    const named = new WeekPickerState('wp', { locale: 'en-US', today: '2024-02-29' })
    expect(named.view.title).toBe('February 2024')
    expect(cells(named).find(day => day.today)!.date).toBe('2024-02-29')
    expect(new MonthPickerState('mp', { today: '2024-02-29' }).view.rows.flat().find(cell => cell.current)!.value).toBe('2024-02')
  })
})

describe('CalendarState with several dates', () => {
  const options = { selectionMode: 'multiple' as const, locale: 'en-US' }

  it('stays on the clicked month when a controlled owner accepts it', () => {
    const controlled = { ...options, values: ['2026-03-05'] }
    const state = new CalendarState(controlled)
    state.page(1)
    const next = state.toggle('2026-04-20')!
    state.sync({ ...controlled, values: next })
    expect([state.month, state.focusedValue]).toEqual([4, '2026-04-20'])
    state.sync({ ...controlled, values: ['2026-08-01'] })
    expect(state.month).toBe(8)
  })

  it('removes a selected date that has become unavailable, and cannot add it again', () => {
    const state = new CalendarState({ ...options, defaultValues: ['2026-03-05', '2026-03-06'], unavailableDates: ['2026-03-05'] })
    const day = () => state.months[0]!.weeks.flat().find(cell => cell.value === '2026-03-05')!
    expect(day().unavailable).toBe(false)
    expect(state.toggle('2026-03-05')).toEqual(['2026-03-06'])
    expect(day().unavailable).toBe(true)
    expect(state.toggle('2026-03-05')).toBeUndefined()
  })

  it('says how many dates are selected, what changed, and why a date was refused', () => {
    const state = new CalendarState({ ...options, defaultValues: ['2026-03-05'], maxSelected: 2, labels: { removed: '{date} is off' } })
    expect(state.status).toBe('Selected dates: 1 of 2')
    state.toggle('2026-03-06')
    expect(state.status).toBe('Selected dates: 2 of 2 · Friday, March 6, 2026 added')
    expect(state.toggle('2026-03-07')).toBeUndefined()
    expect(state.status).toBe('Selected dates: 2 of 2 · no more dates can be added')
    state.toggle('2026-03-06')
    expect(state.status).toBe('Selected dates: 1 of 2 · Friday, March 6, 2026 is off')
    state.reset()
    expect(state.status).toBe('Selected dates: 1 of 2')
    expect(new CalendarState({ defaultValue: '2026-03-05' }).status).toBe('')
  })
})
