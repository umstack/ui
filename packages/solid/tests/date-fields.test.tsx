import { createSignal, flush } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { calendarMultiContract, type CalendarMultiContractProps } from '../../core/test-support/calendar-multi-contract.js'
import { datePickerContract, type DatePickerContractProps } from '../../core/test-support/date-picker-contract.js'
import { durationFieldContract, type DurationFieldContractProps } from '../../core/test-support/duration-field-contract.js'
import { monthPickerContract, type MonthPickerContractProps } from '../../core/test-support/month-picker-contract.js'
import { repeatRuleContract, type RepeatRuleContractProps } from '../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract, type WeekPickerContractProps } from '../../core/test-support/week-picker-contract.js'
import { workingHoursContract, type WorkingHoursContractProps } from '../../core/test-support/working-hours-contract.js'
import { Calendar } from '../src/calendar.js'
import { DatePicker } from '../src/date-picker.js'
import { DurationField } from '../src/duration-field.js'
import { MonthPicker } from '../src/month-picker.js'
import { RepeatRule } from '../src/repeat-rule.js'
import { WeekPicker } from '../src/week-picker.js'
import { WorkingHours } from '../src/working-hours.js'

function mountInForm<P extends object>(renderItem: (props: () => P) => JSX.Element) {
  return (host: HTMLElement, initial: P) => {
    const [box, setBox] = createSignal({ current: { ...initial } })
    const destroy = render(() => <form>{renderItem(() => box().current)}</form>, host)
    const settle = async () => {
      flush()
      await Promise.resolve()
      flush()
    }
    return {
      update: async (next: P) => {
        setBox({ current: { ...next } })
        await settle()
      },
      flush: settle,
      destroy,
    }
  }
}

calendarMultiContract('Solid', mountInForm<CalendarMultiContractProps>(p => <Calendar {...p()} />))
monthPickerContract('Solid', mountInForm<MonthPickerContractProps>(p => <MonthPicker {...p()} />))
weekPickerContract('Solid', mountInForm<WeekPickerContractProps>(p => <WeekPicker {...p()} />))
durationFieldContract('Solid', mountInForm<DurationFieldContractProps>(p => <DurationField {...p()} />))
workingHoursContract('Solid', mountInForm<WorkingHoursContractProps>(p => <WorkingHours {...p()} />))
repeatRuleContract('Solid', mountInForm<RepeatRuleContractProps>(p => <RepeatRule {...p()} />))
datePickerContract('Solid', mountInForm<DatePickerContractProps>(p => <DatePicker {...p()} />))
