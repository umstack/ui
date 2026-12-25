import { flushSync, mount, tick, unmount } from 'svelte'
import { calendarMultiContract } from '../../core/test-support/calendar-multi-contract.js'
import { durationFieldContract } from '../../core/test-support/duration-field-contract.js'
import { monthPickerContract } from '../../core/test-support/month-picker-contract.js'
import { repeatRuleContract } from '../../core/test-support/repeat-rule-contract.js'
import { weekPickerContract } from '../../core/test-support/week-picker-contract.js'
import { workingHoursContract } from '../../core/test-support/working-hours-contract.js'
import Harness from './DateFieldsHarness.svelte'

function makeMount<P>(kind: 'calendar' | 'month-picker' | 'week-picker' | 'duration-field' | 'working-hours' | 'repeat-rule') {
  return (host: HTMLElement, initial: P) => {
    const app = mount(Harness, { target: host, props: { kind, initial: initial as never } })
    const flush = async () => {
      flushSync()
      await tick()
      flushSync()
    }
    return {
      update: async (next: P) => {
        app.update(next as never)
        await flush()
      },
      flush,
      destroy: () => unmount(app),
    }
  }
}

calendarMultiContract('Svelte', makeMount('calendar'))
monthPickerContract('Svelte', makeMount('month-picker'))
weekPickerContract('Svelte', makeMount('week-picker'))
durationFieldContract('Svelte', makeMount('duration-field'))
workingHoursContract('Svelte', makeMount('working-hours'))
repeatRuleContract('Svelte', makeMount('repeat-rule'))
