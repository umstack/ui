import type { NaturalDateInputLabels } from '@umstack/core'
import { getContentLocale } from './i18n'

export interface NaturalDateExampleCopy {
  locale: string
  referenceDate: string
  defaultValue: string
  label: string
  placeholder: string
  description: string
  submit: string
  reset: string
  labels: Partial<NaturalDateInputLabels> | undefined
  describe: (value: string) => string
  describeSubmission: (form: HTMLFormElement) => string
}

const ukLabels: NaturalDateInputLabels = {
  field: 'Дата',
  accept: 'Прийняти',
  clear: 'Очистити дату',
  interpreted: formatted => `Розпізнано як ${formatted}`,
  hint: 'Натисніть Enter або «Прийняти» для підтвердження',
  accepted: formatted => `Встановлено дату: ${formatted}`,
  cleared: 'Дату очищено',
  required: 'Введіть дату.',
  invalid: 'Не вдалося розпізнати дату. Спробуйте «завтра», «15 січня» або «2026-01-15».',
  beforeMin: min => `Дата має бути не раніше ${min}.`,
  afterMax: max => `Дата має бути не пізніше ${max}.`,
  unavailable: 'Ця дата недоступна. Виберіть іншу дату.',
  unaccepted: 'Натисніть Enter або «Прийняти», щоб підтвердити розпізнану дату.',
}

export function naturalDateExample(): NaturalDateExampleCopy {
  const isUk = getContentLocale() === 'uk'
  return {
    locale: isUk ? 'uk-UA' : 'en-US',
    referenceDate: '2026-12-25',
    defaultValue: '2026-12-26',
    label: isUk ? 'Дата здачі' : 'Deadline',
    placeholder: isUk ? 'завтра, вчора, 15 січня…' : 'tomorrow, yesterday, 15 Jan…',
    description: isUk
      ? 'Опорна дата: 2026-12-25. Спробуйте «завтра», «вчора», «15 січня» або «tomorrow».'
      : 'Reference date: 2026-12-25. Try "tomorrow", "yesterday", "15 січня", or "in 3 days".',
    submit: isUk ? 'Надіслати' : 'Submit',
    reset: isUk ? 'Скинути' : 'Reset',
    labels: isUk ? ukLabels : undefined,
    describe: value => isUk
      ? `Підтверджене ISO значення: ${value || 'порожньо'}`
      : `Accepted ISO value: ${value || 'empty'}`,
    describeSubmission: form => {
      const value = String(new FormData(form).get('deadline') ?? '')
      return isUk
        ? `Надіслано deadline=${value || '(порожньо)'}`
        : `Submitted deadline=${value || '(empty)'}`
    },
  }
}
