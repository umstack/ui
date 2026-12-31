import type {
  CodeFieldDiagnostic,
  CodeFieldLabels,
  FormWizardLabels,
  FormWizardStep,
  FormWizardValues,
  MarkdownEditorLabels,
  TextEditorLabels,
} from '@umstack/core'
import { getContentLocale } from './i18n'

const isUk = () => getContentLocale() === 'uk'

const ukPlural = new Intl.PluralRules('uk')
const plural = (count: number, one: string, few: string, many: string) =>
  `${count} ${{ one, few, many, other: many, two: many, zero: many }[ukPlural.select(count)]}`
const ukErrors = (count: number) => plural(count, 'помилка', 'помилки', 'помилок')
const ukCharacters = (count: number) => plural(count, 'символ', 'символи', 'символів')

export function textEditorExample() {
  if (isUk()) {
    const labels: Partial<TextEditorLabels> = {
      field: 'Текстовий редактор',
      toolbar: 'Форматування тексту',
      bold: 'Жирний',
      italic: 'Курсив',
      bulletList: 'Маркований список',
      orderedList: 'Нумерований список',
      link: 'Посилання',
      undo: 'Скасувати',
      redo: 'Повторити',
      clearFormat: 'Очистити форматування',
      linkPanel: 'Додати або змінити посилання',
      linkUrl: 'Адреса посилання',
      linkUrlPlaceholder: 'https://example.com',
      linkText: 'Текст посилання',
      linkTextPlaceholder: 'Видимий текст',
      linkApply: 'Застосувати',
      linkRemove: 'Видалити',
      linkCancel: 'Скасувати',
      invalidUrl: 'Введіть коректну адресу http, https, mailto, tel або відносний шлях.',
      required: 'Введіть текст оголошення.',
      tooLong: (current, max) => `Текст задовгий: ${current} із ${max} символів.`,
      characters: (current, max) => max === undefined ? ukCharacters(current) : `${current} із ${max}`,
      formatApplied: label => `${label}: увімкнено.`,
      formatRemoved: label => `${label}: вимкнено.`,
      pasted: 'Вставлено очищений текст.',
      undone: 'Скасовано.',
      redone: 'Повторено.',
    }
    return {
      label: 'Оголошення курсу',
      description: 'Жирний шрифт, курсив, списки й посилання. Вставлений текст очищується від чужого форматування.',
      placeholder: 'Напишіть оголошення для студентів…',
      defaultValue: '<p>Ласкаво просимо на курс <strong>Веб-розробка</strong>!</p><ul><li>Перша лекція у вівторок о 10:00</li><li>Матеріали на <a href="https://umstack.dev" rel="noopener noreferrer">порталі курсу</a></li></ul>',
      labels,
      submit: 'Зберегти оголошення',
      reset: 'Скинути',
      pasteUnsafe: 'Вставити небезпечний HTML',
      size: (value: string) => `HTML: ${ukCharacters(value.length)}`,
    }
  }
  return {
    label: 'Course announcement',
    description: 'Bold, italic, lists, and links. Pasted text loses all other formatting.',
    placeholder: 'Write an announcement for enrolled students…',
    defaultValue: '<p>Welcome to <strong>Web Engineering</strong>!</p><ul><li>First lecture is Tuesday at 10:00</li><li>Resources on the <a href="https://umstack.dev" rel="noopener noreferrer">course portal</a></li></ul>',
    labels: {} as Partial<TextEditorLabels>,
    submit: 'Save announcement',
    reset: 'Reset',
    pasteUnsafe: 'Paste hostile HTML',
    size: (value: string) => `HTML: ${value.length} characters`,
  }
}

export function markdownEditorExample() {
  if (isUk()) {
    const labels: Partial<MarkdownEditorLabels> = {
      field: 'Редактор Markdown',
      toolbar: 'Форматування Markdown',
      modeGroup: 'Режим перегляду',
      write: 'Редактор',
      preview: 'Перегляд',
      split: 'Поруч',
      previewRegion: 'Попередній перегляд Markdown',
      emptyPreview: 'Поки немає тексту для перегляду.',
      bold: 'Жирний',
      italic: 'Курсив',
      heading: 'Заголовок',
      link: 'Посилання',
      bulletList: 'Маркований список',
      orderedList: 'Нумерований список',
      quote: 'Цитата',
      code: 'Код',
      sampleText: 'текст',
      sampleLinkText: 'назва посилання',
      required: 'Введіть опис курсу у Markdown.',
      modeChanged: mode => `Режим: ${mode}.`,
    }
    return {
      label: 'Силабус курсу (Markdown)',
      description: 'Пишіть у Markdown і одразу дивіться результат. HTML у тексті показується як звичайний текст.',
      defaultValue: '# Програма курсу\n\nВивчаємо **доступні компоненти** та *семантичний HTML*.\n\n- [x] Тиждень 1: Основи\n- [ ] Тиждень 2: Форми й редактори\n\n> Документація: [umstack](https://umstack.dev)',
      labels,
      size: (value: string) => `Markdown: ${ukCharacters(value.length)}`,
    }
  }
  return {
    label: 'Course syllabus (Markdown)',
    description: 'Write Markdown and see the result next to it. HTML in the text is shown as plain text.',
    defaultValue: '# Course Syllabus\n\nLearn **accessible components** and *semantic HTML*.\n\n- [x] Week 1: Foundations\n- [ ] Week 2: Forms and editors\n\n> Docs: [umstack](https://umstack.dev)',
    labels: {} as Partial<MarkdownEditorLabels>,
    size: (value: string) => `Markdown: ${value.length} characters`,
  }
}

export function codeFieldExample() {
  const sampleJson = '{\n  "course": "Алгоритми",\n  "credits": 4,\n  "maxStudents": 60\n}'
  const invalidJson = '{\n  "course": "Алгоритми",\n  "credits": ,\n  "maxStudents": 60\n}'
  const validateJson = (src: string): CodeFieldDiagnostic[] => {
    try {
      const parsed = JSON.parse(src) as Record<string, unknown>
      const diags: CodeFieldDiagnostic[] = []
      if (typeof parsed.credits === 'number' && parsed.credits > 10) {
        const line = src.split('\n').findIndex(l => l.includes('"credits"')) + 1
        diags.push({
          line: Math.max(1, line),
          column: 3,
          severity: 'warning',
          message: isUk() ? 'Зазвичай курс має не більше 10 кредитів.' : 'Courses normally carry at most 10 credits.',
        })
      }
      return diags
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Invalid JSON'
      const place = /line (\d+) column (\d+)/i.exec(msg)
      const fallbackLine = Math.max(1, src.split('\n').findIndex(l => l.includes(': ,')) + 1)
      return [{
        line: place ? Number(place[1]) : fallbackLine,
        column: place ? Number(place[2]) : 14,
        severity: 'error',
        message: isUk() ? 'JSON тут не читається. Можливо, бракує значення, лапок або зайва кома.' : `JSON syntax error: ${msg}`,
      }]
    }
  }

  const labels: Partial<CodeFieldLabels> = isUk()
    ? {
        field: 'Поле коду',
        diagnostics: 'Помилки та попередження коду',
        noDiagnostics: 'Помилок немає',
        errorLabel: 'Помилка',
        warningLabel: 'Попередження',
        infoLabel: 'Підказка',
        lineColumn: (line, column) => `Рядок ${line}, стовпець ${column}`,
        diagnosticItem: (severity, line, column, message) => `${severity}, рядок ${line}${column ? `, стовпець ${column}` : ''}: ${message}`,
        diagnosticCount: (errors, warnings) => [
          errors ? ukErrors(errors) : '',
          warnings ? plural(warnings, 'попередження', 'попередження', 'попереджень') : '',
        ].filter(Boolean).join(', '),
        moreDiagnostics: count => `Ще ${count}. Вони з’являться, коли ви виправите перші.`,
        jumpedTo: (line, column) => `Перехід: рядок ${line}, стовпець ${column}.`,
        tabHint: 'Клавіша Tab додає відступ. Щоб вийти з поля, натисніть Escape, а тоді Tab.',
        tabEscaped: 'Тепер Tab переведе фокус далі.',
        required: 'Введіть JSON-конфігурацію.',
      }
    : {}

  return {
    label: isUk() ? 'Конфігурація курсу (JSON)' : 'Course configuration (JSON)',
    description: isUk()
      ? 'Натисніть на помилку під полем або клавішу F8, щоб перейти до рядка.'
      : 'Select a problem below the field, or press F8, to go to its line.',
    sampleJson,
    invalidJson,
    validateJson,
    labels,
  }
}

export function formWizardExample() {
  const uk = isUk()
  const steps: FormWizardStep[] = uk
    ? [
        { id: 'student', title: 'Студент', description: 'Особисті дані' },
        { id: 'course', title: 'Курс', description: 'Напрям і група' },
        { id: 'notes', title: 'Побажання', optional: true },
      ]
    : [
        { id: 'student', title: 'Student', description: 'Personal details' },
        { id: 'course', title: 'Course', description: 'Track and group' },
        { id: 'notes', title: 'Notes', optional: true },
      ]

  const labels: Partial<FormWizardLabels> = uk
    ? {
        wizard: 'Реєстрація на курс',
        stepsNav: 'Кроки реєстрації',
        previous: 'Назад',
        next: 'Далі',
        submit: 'Завершити реєстрацію',
        saveDraft: 'Зберегти чернетку',
        restoreDraft: 'Відновити чернетку',
        discardDraft: 'Видалити',
        draftAvailable: 'Знайдено збережену чернетку цієї форми.',
        draftSaved: 'Чернетку збережено.',
        draftRestored: 'Чернетку відновлено.',
        draftDiscarded: 'Чернетку видалено.',
        draftNotSaved: 'Не вдалося зберегти чернетку в цьому браузері. Завершіть форму, не закриваючи сторінку.',
        optional: 'Необов’язково',
        stepPosition: (c, t, title) => `Крок ${c} з ${t}: ${title}`,
        stepErrorsHeading: count => `Виправте на цьому кроці: ${ukErrors(count)}`,
        stepErrorBadge: ukErrors,
        stepCompleted: 'Завершено',
        fixStepErrors: (title, count) => `${title}: ${ukErrors(count)}.`,
        invalidField: 'Перевірте це поле.',
      }
    : {}

  const validateStep = (stepId: string, values: Readonly<FormWizardValues>) => {
    const text = (name: string) => String(values[name] ?? '').trim()
    if (stepId === 'student' && text('fullName') && text('fullName').length < 3) {
      return { fullName: uk ? 'Ім’я має містити щонайменше 3 символи.' : 'Full name must be at least 3 characters.' }
    }
    if (stepId === 'course' && text('group') && !/^\p{L}+-\d+$/u.test(text('group'))) {
      return { group: uk ? 'Запишіть групу так: МА-11.' : 'Write the group like MA-11.' }
    }
    return undefined
  }

  return {
    label: uk ? 'Покрокова реєстрація на курс' : 'Multi-step course registration',
    steps,
    labels,
    validateStep,
    fields: uk
      ? {
          fullName: 'Прізвище та ім’я',
          email: 'Електронна пошта',
          group: 'Навчальна група',
          track: 'Напрям',
          notes: 'Додаткові побажання',
        }
      : {
          fullName: 'Full name',
          email: 'Email address',
          group: 'Study group',
          track: 'Track',
          notes: 'Additional notes',
        },
  }
}
