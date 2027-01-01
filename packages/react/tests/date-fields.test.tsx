import { act, StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { calendarMultiContract } from '../../core/test-support/calendar-multi-contract.js'
import { datePickerContract } from '../../core/test-support/date-picker-contract.js'
import { durationFieldContract } from '../../core/test-support/duration-field-contract.js'
import { monthPickerContract } from '../../core/test-support/month-picker-contract.js'
import { repeatRuleContract } from '../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract } from '../../core/test-support/week-picker-contract.js'
import { workingHoursContract } from '../../core/test-support/working-hours-contract.js'
import { Calendar } from '../src/calendar.js'
import { DatePicker } from '../src/date-picker.js'
import { DurationField } from '../src/duration-field.js'
import { MonthPicker } from '../src/month-picker.js'
import { RepeatRule } from '../src/repeat-rule.js'
import { WeekPicker } from '../src/week-picker.js'
import { WorkingHours } from '../src/working-hours.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

function mountInForm<P>(render: (props: P) => React.ReactNode) {
  return async (host: HTMLElement, initial: P) => {
    const root = createRoot(host)
    const update = (props: P) => runAct(async () => {
      root.render(<StrictMode><form>{render(props)}</form></StrictMode>)
    })
    await update(initial)
    return {
      update,
      flush: () => runAct(async () => { await Promise.resolve() }),
      destroy: () => runAct(async () => { root.unmount() }),
    }
  }
}

calendarMultiContract('React', mountInForm(props => <Calendar {...props} />))
monthPickerContract('React', mountInForm(props => <MonthPicker {...props} />))
weekPickerContract('React', mountInForm(props => <WeekPicker {...props} />))
durationFieldContract('React', mountInForm(props => <DurationField {...props} />))
workingHoursContract('React', mountInForm(props => <WorkingHours {...props} />))
repeatRuleContract('React', mountInForm(props => <RepeatRule {...props} />))
datePickerContract('React', mountInForm(props => <DatePicker {...props} />), {
  render: props => renderToString(<form><DatePicker {...props} /></form>),
  async hydrate(host, props) {
    let root!: ReturnType<typeof hydrateRoot>
    await runAct(async () => { root = hydrateRoot(host, <form><DatePicker {...props} /></form>) })
    return { destroy: () => runAct(async () => { root.unmount() }) }
  },
})

it('server-renders date-fields components with canonical form values', () => {
  expect(renderToString(<MonthPicker name="m" defaultValue="2026-09" locale="en-US" />)).toContain('value="2026-09"')
  expect(renderToString(<WeekPicker name="w" defaultValue="2026-W53" locale="en-US" />)).toContain('value="2026-W53"')
  const dur = renderToString(<DurationField name="d" minutesName="dm" defaultValue="PT1H30M" />)
  expect(dur).toContain('name="d" value="PT1H30M"')
  expect(dur).toContain('name="dm" value="90"')
  expect(renderToString(<WorkingHours name="wh" locale="en-US" />)).toContain('working-hours-day')
  const rr = renderToString(<RepeatRule name="r" startDate="2026-01-05" defaultValue="FREQ=WEEKLY;INTERVAL=2;BYDAY=MO" locale="en-US" />)
  expect(rr).toContain('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO')
  expect(rr).toContain('2026-01-19')
})
