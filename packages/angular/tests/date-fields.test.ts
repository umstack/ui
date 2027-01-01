import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal, type Type } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { parseIsoDuration, type WorkingHoursSchedule } from '@umstack/core'
import { calendarMultiContract, type CalendarMultiContractProps } from '../../core/test-support/calendar-multi-contract.js'
import { datePickerContract, type DatePickerContractProps } from '../../core/test-support/date-picker-contract.js'
import { durationFieldContract, type DurationFieldContractProps } from '../../core/test-support/duration-field-contract.js'
import { monthPickerContract, type MonthPickerContractProps } from '../../core/test-support/month-picker-contract.js'
import { repeatRuleContract, type RepeatRuleContractProps } from '../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract, type WeekPickerContractProps } from '../../core/test-support/week-picker-contract.js'
import { workingHoursContract, type WorkingHoursContractProps } from '../../core/test-support/working-hours-contract.js'
import { UmCalendar } from '../dist/calendar.js'
import { UmDatePicker } from '../dist/date-picker.js'
import { UmDurationField } from '../dist/duration-field.js'
import { UmMonthPicker } from '../dist/month-picker.js'
import { UmRepeatRule } from '../dist/repeat-rule.js'
import { UmWeekPicker } from '../dist/week-picker.js'
import { UmWorkingHours } from '../dist/working-hours.js'

function makeMount<P>(HostClass: Type<{ props: ReturnType<typeof signal<P>> }>) {
  return async (host: HTMLElement, initial: P) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const ref = createComponent(HostClass, { environmentInjector: app.injector, hostElement: host })
    ref.instance.props.set(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    return {
      async update(next: P) {
        ref.instance.props.set(next)
        await flush()
      },
      flush,
      destroy() {
        ref.destroy()
        app.destroy()
      },
    }
  }
}

class CalendarMultiHost {
  readonly props = signal<CalendarMultiContractProps>({})
  onValuesChange(values: string[]) { this.props().onValuesChange?.(values) }
}
Component({
  standalone: true,
  imports: [UmCalendar],
  template: `
    <um-calendar
      [selectionMode]="props().selectionMode"
      [values]="props().values"
      [defaultValues]="props().defaultValues"
      [maxSelected]="props().maxSelected"
      [labels]="props().labels"
      [defaultFocusedValue]="props().defaultFocusedValue"
      [label]="props().label"
      [locale]="props().locale"
      [min]="props().min"
      [max]="props().max"
      [unavailableDates]="props().unavailableDates"
      [disabled]="props().disabled"
      [readOnly]="props().readOnly"
      (valuesChange)="onValuesChange($event)"
    />
  `,
})(CalendarMultiHost)

class MonthPickerHost {
  readonly props = signal<MonthPickerContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value) }
  onFocusChange(value: string) { this.props().onFocusChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmMonthPicker],
  template: `
    <form>
      <um-month-picker
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [focusedValue]="props().focusedValue"
        [defaultFocusedValue]="props().defaultFocusedValue"
        [min]="props().min"
        [max]="props().max"
        [unavailableMonths]="props().unavailableMonths"
        [today]="props().today"
        [locale]="props().locale"
        [clearable]="props().clearable"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [labels]="props().labels"
        (valueChange)="onValueChange($event)"
        (focusChange)="onFocusChange($event)"
      />
    </form>
  `,
})(MonthPickerHost)

class WeekPickerHost {
  readonly props = signal<WeekPickerContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value) }
  onFocusChange(date: string) { this.props().onFocusChange?.(date) }
}
Component({
  standalone: true,
  imports: [UmWeekPicker],
  template: `
    <form>
      <um-week-picker
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [focusedValue]="props().focusedValue"
        [defaultFocusedValue]="props().defaultFocusedValue"
        [min]="props().min"
        [max]="props().max"
        [unavailableWeeks]="props().unavailableWeeks"
        [today]="props().today"
        [locale]="props().locale"
        [firstDayOfWeek]="props().firstDayOfWeek"
        [clearable]="props().clearable"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [labels]="props().labels"
        (valueChange)="onValueChange($event)"
        (focusChange)="onFocusChange($event)"
      />
    </form>
  `,
})(WeekPickerHost)

class DurationFieldHost {
  readonly props = signal<DurationFieldContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value, value ? (parseIsoDuration(value) ?? null) : null) }
  onMinutesChange(minutes: number | null) { this.props().onMinutesChange?.(minutes) }
}
Component({
  standalone: true,
  imports: [UmDurationField],
  template: `
    <form>
      <um-duration-field
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [minutes]="props().minutes"
        [defaultMinutes]="props().defaultMinutes"
        [min]="props().min"
        [max]="props().max"
        [step]="props().step"
        [allowZero]="props().allowZero"
        [clearable]="props().clearable"
        [hideStepper]="props().hideStepper"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [minutesName]="props().minutesName"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [labels]="props().labels"
        (valueChange)="onValueChange($event)"
        (minutesChange)="onMinutesChange($event)"
      />
    </form>
  `,
})(DurationFieldHost)

class WorkingHoursHost {
  readonly props = signal<WorkingHoursContractProps>({})
  onValueChange(value: WorkingHoursSchedule) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmWorkingHours],
  template: `
    <form>
      <um-working-hours
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [locale]="props().locale"
        [firstDayOfWeek]="props().firstDayOfWeek"
        [allowOvernight]="props().allowOvernight"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [labels]="props().labels"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(WorkingHoursHost)

class RepeatRuleHost {
  readonly props = signal<RepeatRuleContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmRepeatRule],
  template: `
    <form>
      <um-repeat-rule
        [value]="props().value"
        [defaultValue]="props().defaultValue"
        [startDate]="props().startDate"
        [min]="props().min"
        [max]="props().max"
        [unavailableDates]="props().unavailableDates"
        [previewCount]="props().previewCount"
        [locale]="props().locale"
        [firstDayOfWeek]="props().firstDayOfWeek"
        [required]="props().required"
        [disabled]="props().disabled"
        [readOnly]="props().readOnly"
        [name]="props().name"
        [label]="props().label"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [labels]="props().labels"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(RepeatRuleHost)

calendarMultiContract('Angular', makeMount(CalendarMultiHost))
monthPickerContract('Angular', makeMount(MonthPickerHost))
weekPickerContract('Angular', makeMount(WeekPickerHost))
durationFieldContract('Angular', makeMount(DurationFieldHost))
workingHoursContract('Angular', makeMount(WorkingHoursHost))
repeatRuleContract('Angular', makeMount(RepeatRuleHost))

class DatePickerHost {
  readonly props = signal<DatePickerContractProps>({})
  onValueChange(value: string) { this.props().onValueChange?.(value) }
}
Component({
  standalone: true,
  imports: [UmDatePicker],
  template: `
    <form>
      <um-date-picker
        [name]="props().name"
        [label]="props().label"
        [value]="props().value ?? ''"
        [defaultValue]="props().defaultValue"
        [description]="props().description"
        [errorMessage]="props().errorMessage"
        [disabled]="!!props().disabled"
        [required]="!!props().required"
        [clearable]="!!props().clearable"
        (valueChange)="onValueChange($event)"
      />
    </form>
  `,
})(DatePickerHost)
datePickerContract('Angular', makeMount<DatePickerContractProps>(DatePickerHost))
