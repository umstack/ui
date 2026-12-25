import type { UmDurationField, UmMonthPicker, UmRepeatRule, UmWeekPicker, UmWorkingHours } from '@umstack/web'
import { dateFieldsExample } from './date-fields-example-data'
import { grid, section, showcase } from './showcase'

function mountRemixLater(container: HTMLElement, kind: 'month-picker' | 'week-picker' | 'duration-field' | 'working-hours' | 'repeat-rule') {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-date-fields').then(({ mountRemixDateField }) => {
    if (!disposed) dispose = mountRemixDateField(kind, container)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function monthPickerPreview(c: HTMLElement) {
  const ex = dateFieldsExample()
  const uk = ex.uk
  c.innerHTML = showcase(
    section(uk ? 'Нативна форма' : 'Native form', `<form id="mp-form" style="display:grid;gap:0.75rem;inline-size:fit-content">
      <um-month-picker name="billingMonth" label="${ex.month.label}" description="${ex.month.description}" locale="${ex.locale}" default-value="${ex.month.defaultValue}" min="${ex.month.min}" max="${ex.month.max}" unavailable-months='["2026-08"]' clearable required></um-month-picker>
      <div style="display:flex;gap:0.5rem">
        <um-button type="submit" color="primary">${ex.submit}</um-button>
        <um-button type="reset" variant="flat">${ex.reset}</um-button>
      </div>
      <output aria-live="polite"></output>
    </form>`),
    section(uk ? 'Сторінка справа наліво (RTL)' : 'Right-to-left (RTL)', `<div dir="rtl" lang="ar"><um-month-picker label="الشهر والسنة" locale="ar-EG" default-value="2026-09"></um-month-picker></div>`),
    section(uk ? 'Стани' : 'States', grid([
      `<um-month-picker label="${uk ? 'З помилкою' : 'With error'}" locale="${ex.locale}" default-value="2026-05" error-message="${uk ? 'Період уже закрито' : 'This period is already closed'}"></um-month-picker>`,
      `<um-month-picker label="${uk ? 'Лише читання' : 'Read only'}" locale="${ex.locale}" default-value="2026-09" readonly></um-month-picker>`,
      `<um-month-picker label="${uk ? 'Вимкнено' : 'Disabled'}" locale="${ex.locale}" default-value="2026-09" disabled></um-month-picker>`,
    ].join(''))),
    section('Remix', '<div id="remix-month-picker-demo"></div>'),
  )
  for (const el of c.querySelectorAll<UmMonthPicker>('um-month-picker')) {
    if (el.getAttribute('locale') === ex.locale) el.labels = ex.month.labels
  }
  const form = c.querySelector<HTMLFormElement>('#mp-form')!
  const picker = form.querySelector<UmMonthPicker>('um-month-picker')!
  const output = form.querySelector('output')!
  const show = () => { output.textContent = `${uk ? 'Значення' : 'Value'}: ${picker.value || '—'}` }
  form.addEventListener('um-value-change', show)
  form.addEventListener('submit', event => {
    event.preventDefault()
    output.textContent = `FormData: ${String(new FormData(form).get('billingMonth'))}`
  })
  form.addEventListener('reset', () => { output.textContent = `${uk ? 'Значення' : 'Value'}: ${ex.month.defaultValue}` })
  show()
  return mountRemixLater(c.querySelector('#remix-month-picker-demo')!, 'month-picker')
}

export function weekPickerPreview(c: HTMLElement) {
  const ex = dateFieldsExample()
  const uk = ex.uk
  c.innerHTML = showcase(
    section(uk ? 'Перехід року (ISO W53 → W01)' : 'ISO year boundary (W53 → W01)', `<form id="wp-form" style="display:grid;gap:0.75rem;inline-size:fit-content">
      <um-week-picker name="sprintWeek" label="${ex.week.label}" description="${ex.week.description}" locale="${ex.locale}" default-value="${ex.week.defaultValue}" min="${ex.week.min}" max="${ex.week.max}" unavailable-weeks='["2027-W01"]' clearable required></um-week-picker>
      <div style="display:flex;gap:0.5rem">
        <um-button type="submit" color="primary">${ex.submit}</um-button>
        <um-button type="reset" variant="flat">${ex.reset}</um-button>
      </div>
      <output aria-live="polite"></output>
    </form>`),
    section(uk ? 'Перший стовпець' : 'First column', grid([
      `<um-week-picker label="${uk ? 'Понеділок (типово)' : 'Monday (default)'}" locale="${ex.locale}" default-value="2026-W01"></um-week-picker>`,
      `<um-week-picker label="${uk ? 'Неділя' : 'Sunday'}" locale="${ex.locale}" first-day-of-week="sun" default-value="2026-W01"></um-week-picker>`,
    ].join(''))),
    section('Remix', '<div id="remix-week-picker-demo"></div>'),
  )
  const form = c.querySelector<HTMLFormElement>('#wp-form')!
  const picker = form.querySelector<UmWeekPicker>('um-week-picker')!
  picker.labels = ex.week.labels
  const output = form.querySelector('output')!
  const show = () => { output.textContent = `${uk ? 'Тиждень' : 'Week'}: ${picker.value || '—'}` }
  form.addEventListener('um-value-change', show)
  form.addEventListener('submit', event => {
    event.preventDefault()
    output.textContent = `FormData: ${String(new FormData(form).get('sprintWeek'))}`
  })
  form.addEventListener('reset', () => { output.textContent = `${uk ? 'Тиждень' : 'Week'}: ${ex.week.defaultValue}` })
  show()
  return mountRemixLater(c.querySelector('#remix-week-picker-demo')!, 'week-picker')
}

export function durationFieldPreview(c: HTMLElement) {
  const ex = dateFieldsExample()
  const uk = ex.uk
  const VARIANTS = ['flat', 'bordered', 'faded', 'underlined'] as const
  c.innerHTML = showcase(
    section(uk ? 'Нативна форма (ISO 8601 + хвилини)' : 'Native form (ISO 8601 + minutes)', `<form id="df-form" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:22rem">
      <um-duration-field name="duration" minutes-name="durationMinutes" label="${ex.duration.label}" description="${ex.duration.description}" default-value="${ex.duration.defaultValue}" min="${ex.duration.min}" max="${ex.duration.max}" step="${ex.duration.step}" clearable required></um-duration-field>
      <div style="display:flex;gap:0.5rem">
        <um-button type="submit" color="primary">${ex.submit}</um-button>
        <um-button type="reset" variant="flat">${ex.reset}</um-button>
      </div>
      <output aria-live="polite"></output>
    </form>`),
    section(uk ? 'Варіанти' : 'Variants', grid(
      VARIANTS.map(v => `<um-duration-field label="${v}" variant="${v}" default-value="PT45M"></um-duration-field>`).join(''),
    )),
    section(uk ? 'Стани' : 'States', grid([
      `<um-duration-field label="${uk ? 'Лише читання' : 'Read only'}" variant="bordered" default-value="PT2H" readonly></um-duration-field>`,
      `<um-duration-field label="${uk ? 'Вимкнено' : 'Disabled'}" variant="bordered" default-value="PT1H15M" disabled></um-duration-field>`,
      `<um-duration-field label="${uk ? 'Без нуля' : 'Non-zero only'}" variant="bordered" default-value="PT0M" allow-zero="false"></um-duration-field>`,
    ].join(''))),
    section('Remix', '<div id="remix-duration-field-demo" style="inline-size:100%"></div>'),
  )
  for (const el of c.querySelectorAll<UmDurationField>('um-duration-field')) el.labels = ex.duration.labels
  const form = c.querySelector<HTMLFormElement>('#df-form')!
  const field = form.querySelector<UmDurationField>('um-duration-field')!
  const output = form.querySelector('output')!
  const show = () => { output.textContent = `ISO: ${field.value || '—'} · ${uk ? 'хв' : 'min'}: ${field.minutes ?? '—'}` }
  form.addEventListener('um-value-change', show)
  form.addEventListener('submit', event => {
    event.preventDefault()
    const data = new FormData(form)
    output.textContent = `FormData → duration=${String(data.get('duration'))}, durationMinutes=${String(data.get('durationMinutes'))}`
  })
  form.addEventListener('reset', () => { output.textContent = `ISO: ${ex.duration.defaultValue} · ${uk ? 'хв' : 'min'}: 90` })
  show()
  return mountRemixLater(c.querySelector('#remix-duration-field-demo')!, 'duration-field')
}

export function workingHoursPreview(c: HTMLElement) {
  const ex = dateFieldsExample()
  const uk = ex.uk
  c.innerHTML = showcase(
    section(uk ? 'Редактор розкладу на 7 днів' : 'Seven-day schedule editor', `<form id="wh-form" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:40rem">
      <um-working-hours name="hours" label="${ex.workingHours.label}" description="${ex.workingHours.description}" locale="${ex.locale}" required></um-working-hours>
      <div style="display:flex;gap:0.5rem">
        <um-button type="submit" color="primary">${ex.submit}</um-button>
        <um-button type="reset" variant="flat">${ex.reset}</um-button>
      </div>
      <output aria-live="polite"></output>
    </form>`),
    section('Remix', '<div id="remix-working-hours-demo" style="inline-size:100%"></div>'),
  )
  const form = c.querySelector<HTMLFormElement>('#wh-form')!
  const editor = form.querySelector<UmWorkingHours>('um-working-hours')!
  editor.labels = ex.workingHours.labels
  editor.defaultValue = ex.workingHours.defaultValue
  const output = form.querySelector('output')!
  const describe = () => {
    const openDays = Object.values(editor.value).filter(day => !day.closed).length
    output.textContent = uk ? `Робочих днів: ${openDays} із 7` : `Open days: ${openDays} of 7`
  }
  form.addEventListener('um-value-change', describe)
  form.addEventListener('submit', event => {
    event.preventDefault()
    output.textContent = `${uk ? 'Надіслано JSON' : 'Submitted JSON'}: ${String(new FormData(form).get('hours')).slice(0, 120)}…`
  })
  describe()
  return mountRemixLater(c.querySelector('#remix-working-hours-demo')!, 'working-hours')
}

export function repeatRulePreview(c: HTMLElement) {
  const ex = dateFieldsExample()
  const uk = ex.uk
  c.innerHTML = showcase(
    section(uk ? 'Кожного другого понеділка до дати' : 'Every second Monday until a date', `<form id="rr-form" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
      <um-repeat-rule name="rrule" label="${ex.repeatRule.label}" description="${ex.repeatRule.description}" locale="${ex.locale}" start-date="${ex.repeatRule.startDate}" default-value="${ex.repeatRule.defaultValue}" unavailable-dates='["2026-01-19"]' required></um-repeat-rule>
      <div style="display:flex;gap:0.5rem">
        <um-button type="submit" color="primary">${ex.submit}</um-button>
        <um-button type="reset" variant="flat">${ex.reset}</um-button>
      </div>
      <output aria-live="polite"></output>
    </form>`),
    section(uk ? 'Без кінцевої дати (кінець місяця)' : 'Never-ending rule (month end)', `<div style="inline-size:100%;max-inline-size:36rem">
      <um-repeat-rule label="${uk ? 'Останній день щомісяця' : 'Last day of every month'}" locale="${ex.locale}" start-date="2024-01-31" default-value="FREQ=MONTHLY;BYMONTHDAY=-1"></um-repeat-rule>
    </div>`),
    section(uk ? 'Правило, яке поле не редагує' : 'A rule the field does not edit', `<div style="inline-size:100%;max-inline-size:36rem">
      <um-repeat-rule label="${uk ? 'Останній робочий день місяця' : 'Last working day of the month'}" locale="${ex.locale}" start-date="2026-01-05" default-value="FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"></um-repeat-rule>
    </div>`),
    section('Remix', '<div id="remix-repeat-rule-demo" style="inline-size:100%"></div>'),
  )
  const form = c.querySelector<HTMLFormElement>('#rr-form')!
  const field = form.querySelector<UmRepeatRule>('um-repeat-rule')!
  const output = form.querySelector('output')!
  const show = () => { output.textContent = `RRULE: ${field.value}` }
  form.addEventListener('um-value-change', show)
  form.addEventListener('submit', event => {
    event.preventDefault()
    output.textContent = `FormData → rrule=${String(new FormData(form).get('rrule'))}`
  })
  form.addEventListener('reset', () => { output.textContent = `RRULE: ${ex.repeatRule.defaultValue}` })
  show()
  return mountRemixLater(c.querySelector('#remix-repeat-rule-demo')!, 'repeat-rule')
}
