import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../register.js'
import { defaultWorkingHours } from '@umstack/core'
import type { UmCalendar } from '../elements/um-calendar.js'
import type { UmDurationField } from '../elements/um-duration-field.js'
import type { UmMonthPicker } from '../elements/um-month-picker.js'
import type { UmRepeatRule } from '../elements/um-repeat-rule.js'
import type { UmWeekPicker } from '../elements/um-week-picker.js'
import type { UmWorkingHours } from '../elements/um-working-hours.js'
import { calendarMultiContract, type CalendarMultiContractProps } from '../../../core/test-support/calendar-multi-contract.js'
import { durationFieldContract, type DurationFieldContractProps } from '../../../core/test-support/duration-field-contract.js'
import { monthPickerContract, type MonthPickerContractProps } from '../../../core/test-support/month-picker-contract.js'
import { repeatRuleContract, type RepeatRuleContractProps } from '../../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract, type WeekPickerContractProps } from '../../../core/test-support/week-picker-contract.js'
import { workingHoursContract, type WorkingHoursContractProps } from '../../../core/test-support/working-hours-contract.js'

function setAttr(el: HTMLElement, name: string, value: string | number | boolean | undefined) {
  if (value === undefined || value === false) el.removeAttribute(name)
  else if (value === true) el.setAttribute(name, '')
  else el.setAttribute(name, String(value))
}

calendarMultiContract('Web', (host, initial) => {
  const el = document.createElement('um-calendar') as UmCalendar
  let onValuesChange = initial.onValuesChange
  const apply = (props: CalendarMultiContractProps) => {
    onValuesChange = props.onValuesChange
    setAttr(el, 'selection-mode', props.selectionMode)
    setAttr(el, 'label', props.label)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'min', props.min)
    setAttr(el, 'max', props.max)
    setAttr(el, 'max-selected', props.maxSelected)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'unavailable-dates', props.unavailableDates ? JSON.stringify(props.unavailableDates) : undefined)
    setAttr(el, 'default-values', props.defaultValues ? JSON.stringify(props.defaultValues) : undefined)
    setAttr(el, 'default-focused-value', props.defaultFocusedValue)
    el.labels = props.labels
    if (props.values) el.values = props.values
  }
  el.addEventListener('um-values-change', event => {
    onValuesChange?.((event as CustomEvent<{ values: string[] }>).detail.values)
  })
  apply(initial)
  host.append(el)
  return {
    update: props => apply(props),
    flush: () => {},
    destroy: () => el.remove(),
  }
}, { controlled: false })

monthPickerContract('Web', (host, initial) => {
  const form = document.createElement('form')
  const el = document.createElement('um-month-picker') as UmMonthPicker
  let onValueChange = initial.onValueChange
  const apply = (props: MonthPickerContractProps) => {
    onValueChange = props.onValueChange
    setAttr(el, 'name', props.name)
    setAttr(el, 'label', props.label)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'default-value', props.defaultValue)
    setAttr(el, 'default-focused-value', props.defaultFocusedValue)
    setAttr(el, 'min', props.min)
    setAttr(el, 'max', props.max)
    setAttr(el, 'today', props.today)
    setAttr(el, 'unavailable-months', props.unavailableMonths ? JSON.stringify(props.unavailableMonths) : undefined)
    setAttr(el, 'clearable', props.clearable)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'description', props.description)
    setAttr(el, 'error-message', props.errorMessage)
    el.labels = props.labels
  }
  el.addEventListener('um-value-change', event => {
    onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(initial)
  form.append(el)
  host.append(form)
  return { update: apply, flush: () => {}, destroy: () => form.remove() }
}, { controlled: false })

weekPickerContract('Web', (host, initial) => {
  const form = document.createElement('form')
  const el = document.createElement('um-week-picker') as UmWeekPicker
  let onValueChange = initial.onValueChange
  const apply = (props: WeekPickerContractProps) => {
    onValueChange = props.onValueChange
    setAttr(el, 'name', props.name)
    setAttr(el, 'label', props.label)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'first-day-of-week', props.firstDayOfWeek)
    setAttr(el, 'default-value', props.defaultValue)
    setAttr(el, 'default-focused-value', props.defaultFocusedValue)
    setAttr(el, 'min', props.min)
    setAttr(el, 'max', props.max)
    setAttr(el, 'today', props.today)
    setAttr(el, 'unavailable-weeks', props.unavailableWeeks ? JSON.stringify(props.unavailableWeeks) : undefined)
    setAttr(el, 'clearable', props.clearable)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'error-message', props.errorMessage)
    el.labels = props.labels
  }
  el.addEventListener('um-value-change', event => {
    onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(initial)
  form.append(el)
  host.append(form)
  return { update: apply, flush: () => {}, destroy: () => form.remove() }
}, { controlled: false })

durationFieldContract('Web', (host, initial) => {
  const form = document.createElement('form')
  const el = document.createElement('um-duration-field') as UmDurationField
  let onValueChange = initial.onValueChange
  const apply = (props: DurationFieldContractProps) => {
    onValueChange = props.onValueChange
    setAttr(el, 'name', props.name)
    setAttr(el, 'minutes-name', props.minutesName)
    setAttr(el, 'label', props.label)
    setAttr(el, 'default-value', props.defaultValue)
    setAttr(el, 'default-minutes', props.defaultMinutes ?? undefined)
    setAttr(el, 'min', props.min)
    setAttr(el, 'max', props.max)
    setAttr(el, 'step', props.step)
    setAttr(el, 'clearable', props.clearable)
    setAttr(el, 'hide-stepper', props.hideStepper)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'error-message', props.errorMessage)
    el.labels = props.labels
  }
  el.addEventListener('um-value-change', event => {
    const detail = (event as CustomEvent<{ value: string; minutes: number | null }>).detail
    onValueChange?.(detail.value, detail.minutes)
  })
  apply(initial)
  form.append(el)
  host.append(form)
  return { update: apply, flush: () => {}, destroy: () => form.remove() }
}, { controlled: false })

workingHoursContract('Web', (host, initial) => {
  const form = document.createElement('form')
  const el = document.createElement('um-working-hours') as UmWorkingHours
  let onValueChange = initial.onValueChange
  const apply = (props: WorkingHoursContractProps) => {
    onValueChange = props.onValueChange
    setAttr(el, 'name', props.name)
    setAttr(el, 'label', props.label)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'first-day-of-week', props.firstDayOfWeek)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    if (props.defaultValue) el.defaultValue = props.defaultValue
    setAttr(el, 'error-message', props.errorMessage)
    el.labels = props.labels
  }
  el.addEventListener('um-value-change', event => {
    onValueChange?.((event as CustomEvent<{ value: UmWorkingHours['value'] }>).detail.value)
  })
  apply(initial)
  form.append(el)
  host.append(form)
  return { update: apply, flush: () => {}, destroy: () => form.remove() }
}, { controlled: false })

repeatRuleContract('Web', (host, initial) => {
  const form = document.createElement('form')
  const el = document.createElement('um-repeat-rule') as UmRepeatRule
  let onValueChange = initial.onValueChange
  const apply = (props: RepeatRuleContractProps) => {
    onValueChange = props.onValueChange
    setAttr(el, 'name', props.name)
    setAttr(el, 'label', props.label)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'start-date', props.startDate)
    setAttr(el, 'min', props.min)
    setAttr(el, 'max', props.max)
    setAttr(el, 'default-value', props.defaultValue)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
    setAttr(el, 'error-message', props.errorMessage)
    el.labels = props.labels
  }
  el.addEventListener('um-value-change', event => {
    onValueChange?.((event as CustomEvent<{ value: string }>).detail.value)
  })
  apply(initial)
  form.append(el)
  host.append(form)
  return { update: apply, flush: () => {}, destroy: () => form.remove() }
}, { controlled: false })

describe('date field elements', () => {
  const mount = <T extends HTMLElement>(html: string) => {
    const form = document.createElement('form')
    form.innerHTML = html
    document.body.append(form)
    return { form, el: form.firstElementChild as T, sent: () => new FormData(form).get('x') }
  }
  const reset = (form: HTMLFormElement) => {
    form.reset()
    vi.runAllTimers()
  }
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
  afterEach(() => {
    document.body.replaceChildren()
    vi.useRealTimers()
  })

  it.each([
    ['um-month-picker', '2026-03'], ['um-week-picker', '2026-W13'], ['um-duration-field', 'PT1H'], ['um-repeat-rule', 'FREQ=DAILY'],
  ])('%s is emptied by value = "" and goes back to its default on reset', (tag, value) => {
    const { form, el, sent } = mount<UmMonthPicker>(`<${tag} name="x" default-value="${value}"></${tag}>`)
    expect(sent()).toBe(value)
    el.value = ''
    expect(sent()).toBe('')
    expect(el.value).toBe('')
    reset(form)
    expect(sent()).toBe(value)
  })

  it('does not let a control that is not shown block the form', () => {
    const { form, el } = mount<UmRepeatRule>('<um-repeat-rule name="x" start-date="2026-01-05" default-value="FREQ=DAILY"></um-repeat-rule>')
    const enabled = () => [...el.querySelectorAll<HTMLInputElement>('input[data-rr-field]')].filter(control => !control.disabled).map(control => control.dataset.rrField)
    expect(enabled()).toEqual(['interval'])
    el.value = 'FREQ=HOURLY'
    expect(enabled()).toEqual([])
    expect(form.checkValidity()).toBe(true)
  })

  it('takes a sentence for other languages from the page', () => {
    const { el } = mount<UmRepeatRule>('<um-repeat-rule locale="de-DE" start-date="2026-01-05" default-value="FREQ=WEEKLY"></um-repeat-rule>')
    el.formatSentence = spec => `Wiederholung: ${spec.freq}`
    expect(el.querySelector('.repeat-rule-summary')!.textContent).toBe('Wiederholung: WEEKLY')
  })

  it('resets working hours to the first schedule, not to one set later', () => {
    const { form, el } = mount<UmWorkingHours>('<um-working-hours name="x"></um-working-hours>')
    const later = defaultWorkingHours()
    later.mon.shifts = [{ start: '10:00', end: '11:00' }]
    const start = () => el.querySelector<HTMLInputElement>('input[data-wh-day="mon"][data-wh-time="start"]')!.value
    el.value = later
    expect(start()).toBe('10:00')
    reset(form)
    expect(start()).toBe('09:00')
  })
})
