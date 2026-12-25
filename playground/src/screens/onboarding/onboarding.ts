import { countText, type LoadScreen, type ScreenLocale } from '../screen'

export type StepStatus = 'open' | 'done' | 'skipped'

export interface OnboardingStep {
  id: string
  title: string
  text: string
  /** Where the person does this step. */
  href: string
  action: string
  optional: boolean
  status: StepStatus
}

export interface OnboardingState {
  steps: OnboardingStep[]
  message: string
}

export const onboardingTexts = {
  en: {
    title: 'First steps',
    subtitle: 'A short list that prepares your course for students.',
    emptyTitle: 'There are no steps for you',
    emptyText: 'Your course is already set up.',
    progress: 'Progress',
    steps: 'Steps',
    next: 'Next',
    optional: 'Optional',
    skipped: 'Skipped',
    skip: 'Skip',
    skipOf: (title: string) => `Skip: ${title}`,
    restore: 'Return to the list',
    restoreOf: (title: string) => `Return to the list: ${title}`,
    allDoneTitle: 'Everything is ready',
    allDoneText: 'You finished every step. Students can join now.',
    someSkippedTitle: 'The main steps are ready',
    again: 'Start again',
    started: 'The list starts from the beginning.',
  },
  uk: {
    title: 'Перші кроки',
    subtitle: 'Короткий список, який підготує ваш курс до зустрічі зі студентами.',
    emptyTitle: 'Для вас немає кроків',
    emptyText: 'Ваш курс уже налаштовано.',
    progress: 'Поступ',
    steps: 'Кроки',
    next: 'Далі',
    optional: 'Необов’язково',
    skipped: 'Пропущено',
    skip: 'Пропустити',
    skipOf: (title: string) => `Пропустити: ${title}`,
    restore: 'Повернути до списку',
    restoreOf: (title: string) => `Повернути до списку: ${title}`,
    allDoneTitle: 'Усе готово',
    allDoneText: 'Ви виконали всі кроки. Студенти вже можуть приєднуватися.',
    someSkippedTitle: 'Основні кроки виконано',
    again: 'Почати спочатку',
    started: 'Список починається спочатку.',
  },
} satisfies Record<ScreenLocale, object>

export const loadOnboarding: LoadScreen<OnboardingStep[]> = async locale => {
  const step = (id: string, title: string, text: string, href: string, action: string, optional = false, status: StepStatus = 'open'): OnboardingStep =>
    ({ id, title, text, href, action, optional, status })
  return {
    status: 'ready',
    data: locale === 'uk' ? [
      step('profile', 'Заповніть профіль', 'Студенти побачать ваше ім’я та фото.', '/profile', 'Відкрити профіль', false, 'done'),
      step('course', 'Опишіть курс', 'Вкажіть назву, мету та дату початку.', '/course/edit', 'Редагувати курс'),
      step('team', 'Запросіть колег', 'Вони допоможуть перевіряти роботи.', '/course/members', 'Запросити колег', true),
      step('publish', 'Опублікуйте курс', 'Після цього студенти зможуть приєднатися.', '/course/publish', 'Перейти до публікації'),
    ] : [
      step('profile', 'Fill in your profile', 'Students will see your name and photo.', '/profile', 'Open the profile', false, 'done'),
      step('course', 'Describe the course', 'Add a name, a goal and a start date.', '/course/edit', 'Edit the course'),
      step('team', 'Invite colleagues', 'They can help you check the work of students.', '/course/members', 'Invite colleagues', true),
      step('publish', 'Publish the course', 'Then students can join it.', '/course/publish', 'Go to publishing'),
    ],
  }
}

export function startOnboarding(steps: OnboardingStep[] = []): OnboardingState {
  return { steps, message: '' }
}

export function setStep(state: OnboardingState, id: string, status: StepStatus): OnboardingState {
  return { steps: state.steps.map(step => step.id === id ? { ...step, status } : step), message: '' }
}

export function restartOnboarding(state: OnboardingState, locale: ScreenLocale): OnboardingState {
  return { steps: state.steps.map(step => ({ ...step, status: 'open' })), message: onboardingTexts[locale].started }
}

/** Numbers and words of the whole list. A skipped step is never counted as finished. */
export function describeOnboarding({ steps }: OnboardingState, locale: ScreenLocale) {
  const texts = onboardingTexts[locale]
  const done = steps.filter(step => step.status === 'done').length
  const skipped = steps.filter(step => step.status === 'skipped').length
  const forms = locale === 'uk'
    ? { one: 'крок', few: 'кроки', many: 'кроків', other: 'кроку' }
    : { one: 'step', other: 'steps' }
  return {
    percent: steps.length ? Math.round(done / steps.length * 100) : 0,
    next: steps.find(step => step.status === 'open')?.id,
    progress: locale === 'uk' ? `Виконано ${done} з ${steps.length}` : `${done} of ${steps.length} done`,
    finished: steps.length > 0 && done + skipped === steps.length
      ? skipped === 0
        ? { title: texts.allDoneTitle, text: texts.allDoneText }
        : {
            title: texts.someSkippedTitle,
            text: locale === 'uk'
              ? `Пропущено: ${countText('uk', skipped, forms)}. До пропущеного можна повернутися будь-коли.`
              : `You skipped ${countText('en', skipped, forms)}. You can come back to this at any time.`,
          }
      : undefined,
  }
}
