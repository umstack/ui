import { describe, expect, it } from 'vitest'
import {
  defaultWorkingHours, normalizeWorkingHours, parseWorkingHoursJson, validateWorkingHours, WorkingHoursState,
} from '../working-hours.js'
import type { WeekdayKey, WorkingHoursSchedule, WorkingHoursShift } from '../working-hours.js'

const shift = (text: string): WorkingHoursShift => {
  const [start, end] = text.split('-') as [string, string]
  return { start, end }
}
const week = (days: Partial<Record<WeekdayKey, string[]>>): WorkingHoursSchedule =>
  normalizeWorkingHours(Object.fromEntries(Object.entries(days).map(([day, shifts]) => [day, { closed: false, shifts: shifts.map(shift) }])))
const issues = (schedule: WorkingHoursSchedule) => validateWorkingHours(schedule, { locale: 'en-US' }).map(issue => `${issue.day}${issue.shiftIndex} ${issue.kind} ${issue.edges}`)

describe('stored working hours', () => {
  it('closes days that are missing or have no shifts instead of inventing hours', () => {
    const schedule = normalizeWorkingHours({ mon: { closed: false, shifts: [shift('10:00-12:00')] }, tue: { closed: false, shifts: [] } })
    expect(schedule.mon).toEqual({ closed: false, shifts: [shift('10:00-12:00')] })
    expect([schedule.tue.closed, schedule.wed.closed, schedule.sun.closed]).toEqual([true, true, true])
    expect(normalizeWorkingHours()).toEqual(defaultWorkingHours())
  })

  it('reads times with seconds and refuses JSON that is not a schedule', () => {
    expect(parseWorkingHoursJson('{"fri":{"closed":false,"shifts":[{"start":"09:00:00","end":"17:30:00"}]}}')!.fri.shifts).toEqual([shift('09:00-17:30')])
    for (const raw of ['{}', '[]', 'null', '{"hours":1}', 'mon']) expect(parseWorkingHoursJson(raw), raw).toBeUndefined()
  })

  it('shows a stored time that is not valid at once, also when the editor is read-only', () => {
    const options = { locale: 'en-US', defaultValue: week({ tue: ['09:00-25:00'] }) }
    const { view } = new WorkingHoursState('wh', options)
    expect(view.error).toBe('Tuesday: Enter valid start and end times.')
    expect(view.customValidity).toBe(view.error)
    expect(view.days.find(day => day.day === 'tue')!.shifts[0]).toMatchObject({ startInvalid: false, endInvalid: true })
    const locked = new WorkingHoursState('wh', { ...options, readOnly: true }).view
    expect([locked.error, locked.customValidity]).toEqual([view.error, ''])
  })
})

describe('midnight', () => {
  it('reads 00:00 to 00:00 as the whole day and 24:00 as the midnight that ends it', () => {
    expect(issues(week({ mon: ['00:00-00:00'], tue: ['00:00-24:00'], wed: ['18:00-24:00'] }))).toEqual([])
    expect(issues(week({ mon: ['00:00-00:00', '12:00-13:00'] }))).toEqual(['mon0 overlap start,end', 'mon1 overlap start,end'])
    expect(issues(week({ mon: ['09:00-09:00'] }))).toEqual(['mon0 empty start,end'])
    const { view } = new WorkingHoursState('wh', { defaultValue: week({ wed: ['18:00-24:00'] }) })
    expect(view.days.find(day => day.day === 'wed')!.shifts[0]).toMatchObject({ end: '00:00', overnight: false })
  })

  it('lets shifts touch, also over midnight and from Sunday to Monday', () => {
    expect(issues(week({ mon: ['06:00-12:00', '12:00-18:00'], sun: ['22:00-06:00'], sat: ['22:00-06:00'] }))).toEqual([])
    expect(issues(week({ mon: ['05:59-12:00'], sun: ['22:00-06:00'] }))).toEqual(['sun0 overnight-overlap end', 'mon0 overnight-overlap start'])
  })
})

describe('adding a break', () => {
  const added = (...shifts: string[]) => {
    const state = new WorkingHoursState('wh', { defaultValue: week({ mon: shifts, tue: ['06:00-12:00'] }) })
    const next = state.addBreak('mon')!
    return next.mon.shifts.map(item => `${item.start}-${item.end}`)
  }

  it.each([
    [['09:00-18:00'], ['09:00-13:00', '14:00-18:00']],
    [['12:00-00:00'], ['12:00-17:30', '18:30-00:00']],
    // The break of a night shift goes before midnight: 02:00 on Monday would be the night before.
    [['22:00-06:00'], ['22:00-22:30', '23:30-06:00']],
    [['09:00-10:00'], ['09:00-10:00', '11:00-14:00']],
    // No room for a sensible proposal, so the person fills in the times.
    [['23:00-06:00'], ['23:00-06:00', '-']],
    [['12:00-20:00', '09:00-10:00'], ['12:00-20:00', '09:00-10:00', '-']],
  ])('of %j gives %j', (before, after) => {
    expect(added(...before)).toEqual(after)
  })
})

describe('errors', () => {
  it('waits with an empty time until focus leaves, but blocks the form', () => {
    const state = new WorkingHoursState('wh', { locale: 'en-US' })
    state.setShiftTime('mon', 0, 'end', '')
    expect(state.view).toMatchObject({ error: '', customValidity: 'Monday: Enter valid start and end times.' })
    state.showValidation()
    expect(state.view.error).toBe('Monday: Enter valid start and end times.')
  })

  it('lists every problem of a day once', () => {
    const state = new WorkingHoursState('wh', { locale: 'en-US', defaultValue: week({ mon: ['09:00-12:00', '11:00-13:00', '15:00-15:00'] }) })
    const monday = state.view.days.find(day => day.day === 'mon')!
    expect(monday.error).toBe('End time must differ from start time. Shifts overlap on Monday.')
    expect(monday.errorId).toBe('wh-mon-error')
  })
})
