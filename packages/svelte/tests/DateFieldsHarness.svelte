<script lang="ts">
  import { untrack } from 'svelte'
  import { Calendar } from '../src/calendar.js'
  import { DatePicker } from '../src/date-picker.js'
  import { DurationField } from '../src/duration-field.js'
  import { MonthPicker } from '../src/month-picker.js'
  import { RepeatRule } from '../src/repeat-rule.js'
  import { WeekPicker } from '../src/week-picker.js'
  import { WorkingHours } from '../src/working-hours.js'
  import type { CalendarMultiContractProps } from '../../core/test-support/calendar-multi-contract.js'
  import type { DatePickerContractProps } from '../../core/test-support/date-picker-contract.js'
  import type { DurationFieldContractProps } from '../../core/test-support/duration-field-contract.js'
  import type { MonthPickerContractProps } from '../../core/test-support/month-picker-contract.js'
  import type { RepeatRuleContractProps } from '../../core/test-support/repeat-rule-contract.js'
  import type { WeekPickerContractProps } from '../../core/test-support/week-picker-contract.js'
  import type { WorkingHoursContractProps } from '../../core/test-support/working-hours-contract.js'

  type Kind = 'calendar' | 'date-picker' | 'month-picker' | 'week-picker' | 'duration-field' | 'working-hours' | 'repeat-rule'
  type AnyProps = CalendarMultiContractProps | DatePickerContractProps | MonthPickerContractProps | WeekPickerContractProps | DurationFieldContractProps | WorkingHoursContractProps | RepeatRuleContractProps

  let { kind, initial }: { kind: Kind; initial: AnyProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: AnyProps) {
    current = next
  }
</script>

<form>
  {#if kind === 'calendar'}
    <Calendar {...(current as CalendarMultiContractProps)} />
  {:else if kind === 'date-picker'}
    <DatePicker {...(current as DatePickerContractProps)} />
  {:else if kind === 'month-picker'}
    <MonthPicker {...(current as MonthPickerContractProps)} />
  {:else if kind === 'week-picker'}
    <WeekPicker {...(current as WeekPickerContractProps)} />
  {:else if kind === 'duration-field'}
    <DurationField {...(current as DurationFieldContractProps)} />
  {:else if kind === 'working-hours'}
    <WorkingHours {...(current as WorkingHoursContractProps)} />
  {:else}
    <RepeatRule {...(current as RepeatRuleContractProps)} />
  {/if}
</form>
