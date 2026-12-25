import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { DurationField } from '@umstack/remix/duration-field'
import { MonthPicker } from '@umstack/remix/month-picker'
import { RepeatRule } from '@umstack/remix/repeat-rule'
import { WeekPicker } from '@umstack/remix/week-picker'
import { WorkingHours } from '@umstack/remix/working-hours'
import { dateFieldsExample } from './date-fields-example-data'

function RemixMonthPickerDemo(handle: Handle) {
  const ex = dateFieldsExample()
  let value = ex.month.defaultValue
  let status = ''
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', inlineSize: 'fit-content' }} mix={[on('submit', event => {
      event.preventDefault()
      status = `FormData: ${String(new FormData(event.currentTarget as HTMLFormElement).get('month'))}`
      void handle.update()
    })]}>
      <MonthPicker name="month" label={`Remix: ${ex.month.label}`} locale={ex.locale} labels={ex.month.labels} value={value} min={ex.month.min} max={ex.month.max} clearable onValueChange={next => { value = next; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}><button type="submit">{ex.submit}</button></div>
      <output aria-live="polite">{status || `Value: ${value || '—'}`}</output>
    </form>
  )
}

function RemixWeekPickerDemo(handle: Handle) {
  const ex = dateFieldsExample()
  let value = ex.week.defaultValue
  let status = ''
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', inlineSize: 'fit-content' }} mix={[on('submit', event => {
      event.preventDefault()
      status = `FormData: ${String(new FormData(event.currentTarget as HTMLFormElement).get('week'))}`
      void handle.update()
    })]}>
      <WeekPicker name="week" label={`Remix: ${ex.week.label}`} locale={ex.locale} labels={ex.week.labels} value={value} min={ex.week.min} max={ex.week.max} clearable onValueChange={next => { value = next; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}><button type="submit">{ex.submit}</button></div>
      <output aria-live="polite">{status || `Value: ${value || '—'}`}</output>
    </form>
  )
}

function RemixDurationFieldDemo(handle: Handle) {
  const ex = dateFieldsExample()
  let value = ex.duration.defaultValue
  let minutes: number | null = 90
  let status = ''
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }} mix={[on('submit', event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget as HTMLFormElement)
      status = `ISO: ${String(data.get('duration'))} · min: ${String(data.get('minutes'))}`
      void handle.update()
    })]}>
      <DurationField name="duration" minutesName="minutes" label={`Remix: ${ex.duration.label}`} labels={ex.duration.labels} value={value} step={ex.duration.step} clearable onValueChange={(next, mins) => { value = next; minutes = mins; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}><button type="submit">{ex.submit}</button></div>
      <output aria-live="polite">{status || `ISO: ${value || '—'} · min: ${minutes ?? '—'}`}</output>
    </form>
  )
}

function RemixWorkingHoursDemo(handle: Handle) {
  const ex = dateFieldsExample()
  let value = ex.workingHours.defaultValue
  let status = ''
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '36rem' }} mix={[on('submit', event => {
      event.preventDefault()
      const raw = String(new FormData(event.currentTarget as HTMLFormElement).get('hours') ?? '')
      status = `Saved (${raw.length} chars)`
      void handle.update()
    })]}>
      <WorkingHours name="hours" label={`Remix: ${ex.workingHours.label}`} locale={ex.locale} labels={ex.workingHours.labels} value={value} onValueChange={next => { value = next; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}><button type="submit">{ex.submit}</button></div>
      <output aria-live="polite">{status}</output>
    </form>
  )
}

function RemixRepeatRuleDemo(handle: Handle) {
  const ex = dateFieldsExample()
  let value = ex.repeatRule.defaultValue
  let status = ''
  return () => (
    <form style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '34rem' }} mix={[on('submit', event => {
      event.preventDefault()
      status = `RRULE: ${String(new FormData(event.currentTarget as HTMLFormElement).get('rrule'))}`
      void handle.update()
    })]}>
      <RepeatRule name="rrule" label={`Remix: ${ex.repeatRule.label}`} locale={ex.locale} startDate={ex.repeatRule.startDate} value={value} onValueChange={next => { value = next; void handle.update() }} />
      <div style={{ display: 'flex', gap: '0.5rem' }}><button type="submit">{ex.submit}</button></div>
      <output aria-live="polite">{status || `RRULE: ${value}`}</output>
    </form>
  )
}

export function mountRemixDateField(kind: 'month-picker' | 'week-picker' | 'duration-field' | 'working-hours' | 'repeat-rule', container: HTMLElement) {
  const root = createRoot(container)
  if (kind === 'month-picker') root.render(<RemixMonthPickerDemo />)
  else if (kind === 'week-picker') root.render(<RemixWeekPickerDemo />)
  else if (kind === 'duration-field') root.render(<RemixDurationFieldDemo />)
  else if (kind === 'working-hours') root.render(<RemixWorkingHoursDemo />)
  else root.render(<RemixRepeatRuleDemo />)
  return () => root.dispose()
}
