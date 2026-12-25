import type {
  CodeFieldDiagnostic,
  CodeFieldLabels,
  FormWizardLabels,
  FormWizardStep,
  MarkdownEditorLabels,
  TextEditorLabels,
} from '@umstack/core'
import { getLocale } from './i18n'

const isUk = () => getLocale() === 'uk'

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
      linkText: 'Текст посилання',
      linkApply: 'Застосувати',
      linkRemove: 'Видалити',
      linkCancel: 'Скасувати',
      invalidUrl: 'Введіть коректну адресу http, https, mailto, tel або відносний шлях.',
      required: 'Введіть текст оголошення.',
      pasted: 'Вставлено очищений текст.',
      undone: 'Скасовано.',
      redone: 'Повторено.',
    }
    return {
      label: 'Оголошення курсу',
      description: 'Підтримує жирний шрифт, списки, перевірені посилання, безпечну вставку HTML і українське введення.',
      placeholder: 'Напишіть оголошення для студентів…',
      defaultValue: '<p>Ласкаво просимо на курс <strong>Веб-розробка</strong>!</p><ul><li>Перша лекція у вівторок о 10:00</li><li>Матеріали на <a href="https://umstack.dev" rel="noopener noreferrer">порталі курсу</a></li></ul>',
      labels,
      submit: 'Зберегти оголошення',
      reset: 'Скинути',
      pasteUnsafe: 'Перевірити безпечну вставку XSS',
      lazyTrigger: 'Завантажити редактор на вимогу',
    }
  }
  return {
    label: 'Course announcement',
    description: 'Supports bold, lists, validated links, safe HTML paste, and Ukrainian composition input.',
    placeholder: 'Write an announcement for enrolled students…',
    defaultValue: '<p>Welcome to <strong>Web Engineering</strong>!</p><ul><li>First lecture is Tuesday at 10:00</li><li>Resources on the <a href="https://umstack.dev" rel="noopener noreferrer">course portal</a></li></ul>',
    labels: {} as Partial<TextEditorLabels>,
    submit: 'Save announcement',
    reset: 'Reset',
    pasteUnsafe: 'Test safe XSS paste',
    lazyTrigger: 'Load editor on demand',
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
      required: 'Введіть опис курсу у Markdown.',
    }
    return {
      label: 'Силабус курсу (Markdown)',
      description: 'Перемикайте режими редагування та попереднього перегляду. Сирий HTML автоматично екранується.',
      defaultValue: '# Програма курсу\n\nВивчаємо **доступні компоненти** та *семантичний HTML*.\n\n- [x] Тиждень 1: Основи\n- [ ] Тиждень 2: Форми й редактори\n\n> Документація: [umstack](https://umstack.dev)',
      labels,
    }
  }
  return {
    label: 'Course syllabus (Markdown)',
    description: 'Switch between Write, Preview, and Split views. Raw HTML is escaped safely in preview.',
    defaultValue: '# Course Syllabus\n\nLearn **accessible components** and *semantic HTML*.\n\n- [x] Week 1: Foundations\n- [ ] Week 2: Forms and editors\n\n> Docs: [umstack](https://umstack.dev)',
    labels: {} as Partial<MarkdownEditorLabels>,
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
      const lineMatch = /line (\d+)/i.exec(msg)
      const fallbackLine = Math.max(1, src.split('\n').findIndex(l => l.includes(': ,')) + 1)
      return [{
        line: lineMatch ? Number.parseInt(lineMatch[1]!, 10) : fallbackLine,
        column: 14,
        severity: 'error',
        message: isUk() ? `Помилка синтаксису JSON: ${msg}` : `JSON syntax error: ${msg}`,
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
        infoLabel: 'Інфо',
        lineColumn: (line, column) => `Ряд ${line}, Стовп ${column}`,
        required: 'Введіть JSON-конфігурацію.',
      }
    : {}

  return {
    label: isUk() ? 'Конфігурація курсу (JSON)' : 'Course configuration (JSON)',
    description: isUk()
      ? 'Натисніть на помилку під редактором або F8, щоб перейти прямо до рядка. Tab не захоплює фокус.'
      : 'Click a diagnostic below or press F8 to jump directly to the line. Tab never traps focus by default.',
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
        optional: 'Необов’язково',
        stepPosition: (c, t, title) => `Крок ${c} з ${t}: ${title}`,
        stepErrorsHeading: count => `Виправте помилки на цьому кроці (${count}):`,
        stepErrorBadge: count => `Помилок: ${count}`,
        stepCompleted: 'Завершено',
      }
    : {}

  const validateStep = (stepId: string, values: Readonly<Record<string, string>>) => {
    if (stepId === 'student' && (values.fullName ?? '').trim().length < 3) {
      return [uk ? 'Ім’я має містити щонайменше 3 символи.' : 'Full name must be at least 3 characters.']
    }
    if (stepId === 'course' && !(values.group ?? '').trim()) {
      return [uk ? 'Вкажіть навчальну групу.' : 'Enter a study group.']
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
