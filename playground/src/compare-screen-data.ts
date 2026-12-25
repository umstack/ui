import type { SelectOption } from '@umstack/core'
import { getContentLocale, type Locale } from './i18n'

export interface CompareScreenCopy {
  readonly heading: string
  readonly studentLabel: string
  readonly studentPlaceholder: string
  readonly studentError: string
  readonly trackLabel: string
  readonly tracks: SelectOption[]
  readonly remindersLabel: string
  readonly termsLabel: string
  readonly termsError: string
  readonly submitLabel: string
  readonly resetLabel: string
  readonly savedTitle: string
  readonly savedBody: (student: string, trackLabel: string, reminders: boolean) => string
  readonly errorTitle: string
}

export function getCompareScreenCopy(locale: Locale = getContentLocale()): CompareScreenCopy {
  if (locale === 'uk') {
    return {
      heading: 'Запис на курс',
      studentLabel: 'Ім’я студента',
      studentPlaceholder: 'Наприклад, Олена Коваль',
      studentError: 'Введіть ім’я студента.',
      trackLabel: 'Напрям навчання',
      tracks: [
        { value: 'web', label: 'Веброзробка' },
        { value: 'data', label: 'Аналіз даних' },
        { value: 'security', label: 'Кібербезпека' },
      ],
      remindersLabel: 'Щотижня нагадувати про терміни',
      termsLabel: 'Погоджуюся з умовами курсу',
      termsError: 'Погодьтеся з умовами курсу, щоб продовжити.',
      submitLabel: 'Записатися',
      resetLabel: 'Скинути',
      savedTitle: 'Запис збережено',
      savedBody: (student, track, reminders) =>
        `${student} · ${track} · ${reminders ? 'нагадування увімкнено' : 'без нагадувань'}`,
      errorTitle: 'Перевірте поля форми',
    }
  }

  return {
    heading: 'Course enrollment',
    studentLabel: 'Student name',
    studentPlaceholder: 'e.g. Olena Koval',
    studentError: 'Enter the student name.',
    trackLabel: 'Study track',
    tracks: [
      { value: 'web', label: 'Web engineering' },
      { value: 'data', label: 'Data analysis' },
      { value: 'security', label: 'Cybersecurity' },
    ],
    remindersLabel: 'Send weekly deadline reminders',
    termsLabel: 'I agree to the course terms',
    termsError: 'Agree to the course terms to continue.',
    submitLabel: 'Enroll',
    resetLabel: 'Reset',
    savedTitle: 'Enrollment saved',
    savedBody: (student, track, reminders) =>
      `${student} · ${track} · ${reminders ? 'reminders on' : 'reminders off'}`,
    errorTitle: 'Check the highlighted fields',
  }
}

export function trackLabelFor(tracks: readonly SelectOption[], value: string): string {
  return tracks.find(item => item.value === value)?.label ?? value
}
