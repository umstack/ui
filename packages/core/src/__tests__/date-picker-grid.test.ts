import { describe, expect, it } from 'vitest'
import {
  addDatePickerDays,
  addDatePickerMonths,
  datePickerKeyAction,
  formatDatePickerValue,
  getDatePickerDays,
  getDatePickerMonthTitle,
  getDatePickerWeekdayLabels,
  getMonthStart,
  parseDatePickerValue,
} from '../date-picker-grid.js'

describe('date-picker grid helpers', () => {
  it('parses and formats strict YYYY-MM-DD dates and rejects invalid calendar dates', () => {
    const parsed = parseDatePickerValue('2026-02-28')
    expect(parsed).toBeInstanceOf(Date)
    expect(formatDatePickerValue(parsed!)).toBe('2026-02-28')

    expect(parseDatePickerValue(undefined)).toBeUndefined()
    expect(parseDatePickerValue('2026-2-5')).toBeUndefined()
    expect(parseDatePickerValue('2026-02-30')).toBeUndefined()
  })

  it('computes month navigation, weekday labels, month title, and constrained grid cells', () => {
    const month = getMonthStart(new Date(2026, 3, 15))
    expect(formatDatePickerValue(month)).toBe('2026-04-01')
    expect(formatDatePickerValue(addDatePickerMonths(month, 1))).toBe('2026-05-01')
    expect(formatDatePickerValue(addDatePickerDays(month, -1))).toBe('2026-03-31')
    expect(getDatePickerWeekdayLabels()).toHaveLength(7)
    expect(getDatePickerMonthTitle(month)).toBe('April 2026')

    const days = getDatePickerDays(
      month,
      parseDatePickerValue('2026-04-15'),
      parseDatePickerValue('2026-04-10'),
      parseDatePickerValue('2026-04-20'),
    )
    expect(days.length % 7).toBe(0)
    expect(days.find((d) => d.key === '2026-04-15')?.selected).toBe(true)
    expect(days.find((d) => d.key === '2026-04-09')?.disabled).toBe(true)
    expect(days.find((d) => d.key === '2026-04-10')?.disabled).toBe(false)
    expect(days.find((d) => d.key === '2026-04-21')?.disabled).toBe(true)
    expect(days.find((d) => d.key === '2026-03-31')?.outside).toBe(true)
  })
})

describe('datePickerKeyAction', () => {
  const press = (target: HTMLElement, key: string, open: boolean, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init })
    let action: string | undefined
    target.addEventListener('keydown', () => { action = datePickerKeyAction(event, open) }, { once: true })
    target.dispatchEvent(event)
    return { action, prevented: event.defaultPrevented }
  }
  const field = document.createElement('input')
  const day = document.createElement('button')

  it.each([['ArrowDown', {}], ['ArrowDown', { altKey: true }], ['F4', {}], [' ', {}]])('opens from the field with %j %j', (key, init) => {
    expect(press(field, key, false, init)).toEqual({ action: 'open', prevented: true })
  })

  it('closes with Escape from the field and from a day', () => {
    expect(press(field, 'Escape', true)).toEqual({ action: 'close', prevented: true })
    expect(press(day, 'Escape', true)).toEqual({ action: 'close', prevented: true })
  })

  it.each([
    ['Escape while closed, which belongs to the dialog around it', field, 'Escape', false, {}],
    ['Enter, which sends the form', field, 'Enter', false, {}],
    ['Tab', field, 'Tab', true, {}],
    ['Space on a button', day, ' ', false, {}],
    ['Space on a day', day, ' ', true, {}],
    ['a browser shortcut', field, 'ArrowDown', false, { metaKey: true }],
  ] as const)('leaves %s alone', (_, target, key, open, init) => {
    expect(press(target, key, open, init)).toEqual({ action: undefined, prevented: false })
  })
})
