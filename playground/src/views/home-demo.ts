import { getDateFormatter } from '@umstack/core'
import type { UmDatePicker, UmLocale } from '@umstack/web'
import { getActiveDemoI18n, t } from '../i18n'
import { el } from '../ui'

interface RoleOption {
  readonly value: string
  readonly label: string
}

/** Split prose around CSS custom properties like `--um-*` so Manrope ligatures never collapse `--` into an en-dash. */
export function renderTokenizedText(text: string): (string | HTMLElement)[] {
  const parts = text.split(/(--um-[\w*-]+)/g)
  const nodes: (string | HTMLElement)[] = []
  for (const part of parts) {
    if (!part) continue
    if (part.startsWith('--um-')) {
      nodes.push(el('code', { className: 'home__inline-code', dir: 'ltr' }, part))
    } else {
      nodes.push(part)
    }
  }
  return nodes
}

const START_TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'] as const

/** The local day as an ISO date. `toISOString` would give the day in UTC. */
function isoDay(daysFromToday: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-')
}

/** Gives every `um-*` element inside it the language, texts and direction of the site. */
export function withSiteLocale(content: HTMLElement): HTMLElement {
  const demo = getActiveDemoI18n()
  const provider = el('um-locale', { lang: demo.locale, dir: demo.direction }, content) as UmLocale
  provider.locales = demo.locales
  return provider
}

/**
 * The live form of the landing page, built only from `um-*` elements. The browser writes its validation messages in its
 * own language and nobody can style them, so `validation-behavior="aria"` turns them off and the fields show our texts.
 * A native `type="time"` field follows the browser language too, so the time is a list in the format of the site language.
 */
export function createHomeHeroDemo(): HTMLElement {
  const { locale } = getActiveDemoI18n()
  const roles: readonly RoleOption[] = [
    { value: 'dev', label: t('home.demoRoleDev') },
    { value: 'design', label: t('home.demoRoleDesign') },
    { value: 'maintainer', label: t('home.demoRoleMaintainer') },
  ]
  const roleLabels = new Map(roles.map(option => [option.value, option.label]))
  const timeFormat = getDateFormatter(locale, { hour: '2-digit', minute: '2-digit' })
  const dateFormat = getDateFormatter(locale, { dateStyle: 'full' })
  const formatTime = (time: string) => timeFormat.format(new Date(`2026-01-01T${time}`))

  const nameInput = el('um-input', {
    name: 'teammate',
    label: t('home.demoNameLabel'),
    placeholder: t('home.demoNamePlaceholder'),
    variant: 'bordered',
    size: 'sm',
    required: '',
  })
  const roleSelect = el('um-select', {
    name: 'role',
    label: t('home.demoRoleLabel'),
    variant: 'bordered',
    size: 'sm',
    value: 'dev',
    options: JSON.stringify(roles),
  })
  // `native` keeps the date checkable here. The picker shows its own translated message, never the one of the browser.
  const datePicker = el('um-date-picker', {
    name: 'startDate',
    label: t('home.demoDateLabel'),
    variant: 'bordered',
    size: 'sm',
    'default-value': isoDay(7),
    min: isoDay(0),
    required: '',
    'validation-behavior': 'native',
  }) as UmDatePicker
  const timeSelect = el('um-select', {
    name: 'startTime',
    label: t('home.demoTimeLabel'),
    variant: 'bordered',
    size: 'sm',
    value: START_TIMES[0],
    options: JSON.stringify(START_TIMES.map(value => ({ value, label: formatTime(value) }))),
  })
  const welcomeSwitch = el(
    'um-switch',
    { name: 'welcomeEmail', color: 'primary', size: 'sm', checked: '' },
    t('home.demoSwitchLabel'),
  )
  const feedback = el('div', { className: 'home__demo-feedback', 'aria-live': 'polite' })

  const form = el(
    'um-form',
    { className: 'home__demo-form', 'validation-behavior': 'aria' },
    el('h2', { className: 'home__demo-heading' }, t('home.demoHeading')),
    nameInput,
    roleSelect,
    el('div', { className: 'home__demo-when' }, datePicker, timeSelect),
    welcomeSwitch,
    el(
      'div',
      { className: 'home__demo-actions' },
      el('um-button', { type: 'submit', color: 'primary' }, t('home.demoSubmit')),
      el('um-button', { type: 'reset', variant: 'bordered' }, t('home.demoReset')),
    ),
    feedback,
  )

  const clearNameError = () => nameInput.removeAttribute('error-message')
  nameInput.addEventListener('input', clearNameError)
  form.addEventListener('reset', () => {
    clearNameError()
    feedback.replaceChildren()
  })
  form.addEventListener('um-submit', (event) => {
    event.preventDefault()
    feedback.replaceChildren()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    const text = (key: string) => String(data.get(key) ?? '').trim()

    const name = text('teammate')
    const dateIsValid = datePicker.checkValidity()
    if (!name) {
      nameInput.setAttribute('error-message', t('home.demoNameError'))
      const field = nameInput.querySelector('input')
      if (field) field.focus()
    }
    if (!name || !dateIsValid) return

    const date = text('startDate')
    const time = text('startTime')
    feedback.append(
      el(
        'um-alert',
        { color: 'success', variant: 'flat', title: t('home.demoSavedTitle') },
        el('p', null, t(data.has('welcomeEmail') ? 'home.demoSavedWithEmail' : 'home.demoSavedBody', {
          name,
          role: roleLabels.get(text('role')) ?? '',
        })),
        el('p', null, `${t('home.demoDateLabel')}: `, el('time', { datetime: date }, dateFormat.format(new Date(`${date}T00:00`)))),
        el('p', null, `${t('home.demoTimeLabel')}: `, el('time', { datetime: time }, formatTime(time))),
      ),
    )
  })

  return el(
    'div',
    { className: 'home__demo' },
    el(
      'div',
      { className: 'home__demo-header' },
      el('span', { className: 'home__demo-caption' }, ...renderTokenizedText(t('home.demoCaption'))),
      el('um-chip', { color: 'primary', variant: 'flat', size: 'sm' }, t('home.demoBadge')),
    ),
    form,
  )
}
