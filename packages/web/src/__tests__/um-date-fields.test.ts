import '../register.js'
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
    setAttr(el, 'unavailable-weeks', props.unavailableWeeks ? JSON.stringify(props.unavailableWeeks) : undefined)
    setAttr(el, 'clearable', props.clearable)
    setAttr(el, 'required', props.required)
    setAttr(el, 'disabled', props.disabled)
    setAttr(el, 'readonly', props.readOnly)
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
