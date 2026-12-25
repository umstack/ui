import '@umstack/web'
import type { UmInput, UmSelect, UmSwitch, UmCheckbox } from '@umstack/web'
import { getCompareScreenCopy, trackLabelFor } from './compare-screen-data'
import type { Locale } from './i18n'
import { el } from './ui'

export function mountCompareWeb(container: HTMLElement, locale: Locale): () => void {
  const copy = getCompareScreenCopy(locale)
  const form = el('form', { className: 'compare-screen__form', novalidate: '' }) as HTMLFormElement
  const alertHost = el('div', { className: 'compare-screen__feedback' })

  const input = el('um-input', {
    name: 'student',
    label: copy.studentLabel,
    placeholder: copy.studentPlaceholder,
    variant: 'bordered',
    required: '',
  }) as unknown as UmInput

  const select = el('um-select', {
    name: 'track',
    label: copy.trackLabel,
    variant: 'bordered',
    value: 'web',
    options: JSON.stringify(copy.tracks),
  }) as unknown as UmSelect

  const reminderSwitch = el('um-switch', { name: 'reminders', checked: '' }, copy.remindersLabel) as unknown as UmSwitch
  const termsCheckbox = el('um-checkbox', { name: 'terms', required: '' }, copy.termsLabel) as unknown as UmCheckbox

  const actions = el(
    'div',
    { className: 'compare-screen__actions' },
    el('um-button', { type: 'submit', color: 'primary' }, copy.submitLabel),
    el('um-button', { type: 'reset', variant: 'bordered' }, copy.resetLabel),
  )

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const studentValue = (input.querySelector('input')?.value ?? '').trim()
    const trackValue = select.querySelector('select')?.value || 'web'
    const remindersOn = Boolean(reminderSwitch.querySelector('input')?.checked)
    const termsChecked = Boolean(termsCheckbox.querySelector('input')?.checked)

    if (!studentValue) {
      input.setAttribute('error-message', copy.studentError)
    } else {
      input.removeAttribute('error-message')
    }

    alertHost.replaceChildren()
    if (!studentValue || !termsChecked) {
      alertHost.append(
        el(
          'um-alert',
          { color: 'danger', title: copy.errorTitle },
          !studentValue ? copy.studentError : copy.termsError,
        ),
      )
      return
    }

    alertHost.append(
      el(
        'um-alert',
        { color: 'success', title: copy.savedTitle },
        copy.savedBody(studentValue, trackLabelFor(copy.tracks, trackValue), remindersOn),
      ),
    )
  })

  form.addEventListener('reset', () => {
    input.removeAttribute('error-message')
    alertHost.replaceChildren()
  })

  form.append(
    el('h3', { className: 'compare-screen__heading' }, copy.heading),
    input as unknown as HTMLElement,
    select as unknown as HTMLElement,
    reminderSwitch as unknown as HTMLElement,
    termsCheckbox as unknown as HTMLElement,
    actions,
    alertHost,
  )

  container.replaceChildren(form)
  return () => container.replaceChildren()
}
