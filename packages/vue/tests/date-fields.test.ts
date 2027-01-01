import { createApp, createSSRApp, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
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

function mountInForm<P extends object>(component: Component) {
  return (host: HTMLElement, initial: P) => {
    const current = ref({ ...initial })
    const app = createApp({ render: () => h('form', [h(component, current.value as Record<string, unknown>)]) })
    app.mount(host)
    return {
      async update(next: P) {
        current.value = { ...next }
        await nextTick()
      },
      flush: async () => {
        await nextTick()
        await nextTick()
      },
      destroy: () => app.unmount(),
    }
  }
}

calendarMultiContract('Vue', mountInForm(Calendar))
monthPickerContract('Vue', mountInForm(MonthPicker))
weekPickerContract('Vue', mountInForm(WeekPicker))
durationFieldContract('Vue', mountInForm(DurationField))
workingHoursContract('Vue', mountInForm(WorkingHours))
repeatRuleContract('Vue', mountInForm(RepeatRule))
datePickerContract('Vue', mountInForm(DatePicker), {
  render: props => renderToString(createSSRApp({ render: () => h('form', [h(DatePicker, { ...props })]) })),
  async hydrate(host, props) {
    const app = createSSRApp({ render: () => h('form', [h(DatePicker, { ...props })]) })
    app.mount(host)
    await nextTick()
    return { destroy: () => app.unmount() }
  },
})

it('server-renders date-fields components in Vue', async () => {
  expect(await renderToString(createSSRApp({ render: () => h(MonthPicker, { name: 'm', defaultValue: '2026-09', locale: 'en-US' }) }))).toContain('value="2026-09"')
  expect(await renderToString(createSSRApp({ render: () => h(WeekPicker, { name: 'w', defaultValue: '2026-W53', locale: 'en-US' }) }))).toContain('value="2026-W53"')
  const dur = await renderToString(createSSRApp({ render: () => h(DurationField, { name: 'd', minutesName: 'dm', defaultValue: 'PT1H30M' }) }))
  expect(dur).toContain('value="PT1H30M"')
  expect(dur).toContain('value="90"')
  expect(await renderToString(createSSRApp({ render: () => h(WorkingHours, { name: 'wh', locale: 'en-US' }) }))).toContain('working-hours-day')
  expect(await renderToString(createSSRApp({ render: () => h(RepeatRule, { name: 'r', startDate: '2026-01-05', defaultValue: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO', locale: 'en-US' }) }))).toContain('2026-01-19')
})
