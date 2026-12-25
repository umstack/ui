import { createRoot } from '@remix-run/component'
import { calendarMultiContract, type CalendarMultiContractProps } from '../../../core/test-support/calendar-multi-contract.js'
import { durationFieldContract, type DurationFieldContractProps } from '../../../core/test-support/duration-field-contract.js'
import { monthPickerContract, type MonthPickerContractProps } from '../../../core/test-support/month-picker-contract.js'
import { repeatRuleContract, type RepeatRuleContractProps } from '../../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract, type WeekPickerContractProps } from '../../../core/test-support/week-picker-contract.js'
import { workingHoursContract, type WorkingHoursContractProps } from '../../../core/test-support/working-hours-contract.js'
import { Calendar } from '../calendar.js'
import { DurationField } from '../duration-field.js'
import { MonthPicker } from '../month-picker.js'
import { RepeatRule } from '../repeat-rule.js'
import { WeekPicker } from '../week-picker.js'
import { WorkingHours } from '../working-hours.js'

function mountInForm<P>(render: (props: P) => ReturnType<typeof createRoot> extends never ? never : JSX.Element) {
  return (host: HTMLElement, initial: P) => {
    const root = createRoot(host)
    const update = (props: P) => {
      root.render(<form>{render(props)}</form>)
      root.flush()
    }
    update(initial)
    return {
      update,
      flush: async () => { await Promise.resolve(); root.flush() },
      destroy: () => root.dispose(),
    }
  }
}

calendarMultiContract('Remix', mountInForm<CalendarMultiContractProps>(props => <Calendar {...props} />))
monthPickerContract('Remix', mountInForm<MonthPickerContractProps>(props => <MonthPicker {...props} />))
weekPickerContract('Remix', mountInForm<WeekPickerContractProps>(props => <WeekPicker {...props} />))
durationFieldContract('Remix', mountInForm<DurationFieldContractProps>(props => <DurationField {...props} />))
workingHoursContract('Remix', mountInForm<WorkingHoursContractProps>(props => <WorkingHours {...props} />))
repeatRuleContract('Remix', mountInForm<RepeatRuleContractProps>(props => <RepeatRule {...props} />))
