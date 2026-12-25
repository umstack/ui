import { categoryLabel, getLocale, translateDescription } from '../i18n'
import { registry } from '../registry'
import { clear, el, statusBadge } from '../ui'
import {
  DECISION_QUESTIONS,
  evaluateWizard,
  pickText,
  resolveRecommendation,
  type WizardStepRecord,
} from '../which-component-model'
import './which-component.css'

const en = {
  title: 'Which component do I need?',
  intro: 'Answer two quick questions to find the right umstack component, with accessibility tips and links to live demos.',
  backHome: 'Back to catalog',
  stepLabel: 'Step {step}',
  restart: 'Start over',
  goBack: 'Previous question',
  yourAnswers: 'Your answers',
  recommended: 'Recommended components',
  moreInCategory: 'More in related categories',
  moreHint: 'New components added to the registry appear here automatically.',
  tipHeading: 'Practical tip',
  liveDemo: 'Live demo',
  referenceOnly: 'Reference',
  announcedResult: 'Found {count} recommended components.',
  announcedQuestion: 'Question: {prompt}',
} as const

const uk: Record<keyof typeof en, string> = {
  title: 'Який компонент мені потрібен?',
  intro: 'Дайте відповідь на два прості запитання, щоб підібрати потрібний компонент umstack із порадами щодо доступності та посиланнями на демо.',
  backHome: 'До каталогу',
  stepLabel: 'Крок {step}',
  restart: 'Почати спочатку',
  goBack: 'Попереднє запитання',
  yourAnswers: 'Ваші відповіді',
  recommended: 'Рекомендовані компоненти',
  moreInCategory: 'Інші компоненти у цих категоріях',
  moreHint: 'Нові компоненти з реєстру з’являються тут автоматично.',
  tipHeading: 'Практична порада',
  liveDemo: 'Інтерактивне демо',
  referenceOnly: 'Довідка',
  announcedResult: 'Підібрано рекомендованих компонентів: {count}.',
  announcedQuestion: 'Запитання: {prompt}',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  const dict = getLocale() === 'uk' ? uk : en
  return dict[key].replace(/\{(\w+)\}/g, (token, name: string) =>
    params[name] === undefined ? token : String(params[name]),
  )
}

export function whichComponentLabel(): string {
  return msg('title')
}

export interface WhichComponentOptions {
  readonly hasLivePreview?: (slug: string) => boolean
}

export function renderWhichComponent(container: HTMLElement, options: WhichComponentOptions = {}): void {
  clear(container)
  const hasLivePreview = options.hasLivePreview ?? (() => true)
  const locale = getLocale()
  let answers: WizardStepRecord[] = []

  const liveRegion = el('p', { className: 'sr-only', role: 'status', 'aria-live': 'polite' })
  const trailBox = el('nav', { className: 'chooser__trail', 'aria-label': msg('yourAnswers') })
  const stageBox = el('div', { className: 'chooser__stage' })

  function renderStage(announce: boolean) {
    const state = evaluateWizard(answers)
    clear(trailBox)
    clear(stageBox)

    if (state.history.length > 0) {
      trailBox.hidden = false
      const list = el('ol', { className: 'chooser__crumbs' })
      state.history.forEach((step, idx) => {
        const question = DECISION_QUESTIONS[step.questionId]
        const option = question?.options.find(item => item.id === step.optionId)
        if (!question || !option) return
        list.append(
          el(
            'li',
            { className: 'chooser__crumb' },
            el(
              'button',
              {
                type: 'button',
                className: 'chooser__crumb-btn',
                onClick() {
                  answers = answers.slice(0, idx)
                  renderStage(true)
                },
              },
              `${msg('stepLabel', { step: idx + 1 })}: ${pickText(option.label, locale)}`,
            ),
          ),
        )
      })
      const controls = el(
        'div',
        { className: 'chooser__trail-actions' },
        el(
          'button',
          {
            type: 'button',
            className: 'chooser__secondary-btn',
            onClick() {
              answers = answers.slice(0, -1)
              renderStage(true)
            },
          },
          `← ${msg('goBack')}`,
        ),
        el(
          'button',
          {
            type: 'button',
            className: 'chooser__secondary-btn',
            onClick() {
              answers = []
              renderStage(true)
            },
          },
          msg('restart'),
        ),
      )
      trailBox.append(list, controls)
    } else {
      trailBox.hidden = true
    }

    if (state.currentQuestionId) {
      const question = DECISION_QUESTIONS[state.currentQuestionId]!
      const promptText = pickText(question.prompt, locale)
      const stepNum = state.history.length + 1
      const optionsGrid = el(
        'div',
        { className: 'chooser__options' },
        ...question.options.map(option =>
          el(
            'button',
            {
              type: 'button',
              className: 'chooser__option',
              onClick() {
                answers = [...state.history, { questionId: question.id, optionId: option.id }]
                renderStage(true)
              },
            },
            el('span', { className: 'chooser__option-title' }, pickText(option.label, locale)),
            el('span', { className: 'chooser__option-hint' }, pickText(option.hint, locale)),
          ),
        ),
      )

      const heading = el('h2', { className: 'chooser__question-title', tabindex: '-1' }, promptText)
      stageBox.append(
        el(
          'section',
          { className: 'chooser__question' },
          el('p', { className: 'chooser__step-tag' }, msg('stepLabel', { step: stepNum })),
          heading,
          el('p', { className: 'chooser__question-sub' }, pickText(question.subtitle, locale)),
          optionsGrid,
        ),
      )
      if (announce) {
        liveRegion.textContent = msg('announcedQuestion', { prompt: promptText })
        heading.focus({ preventScroll: true })
      }
      return
    }

    if (state.recommendation) {
      const resolved = resolveRecommendation(state.recommendation, registry)
      const resultHeading = el('h2', { className: 'chooser__result-title', tabindex: '-1' }, msg('recommended'))

      const primaryGrid = el(
        'div',
        { className: 'chooser__cards' },
        ...resolved.primary.map(entry =>
          el(
            'a',
            { className: 'chooser__card chooser__card--primary', href: `#${entry.slug}` },
            el(
              'div',
              { className: 'chooser__card-head' },
              el('span', { className: 'chooser__card-name' }, entry.name),
              statusBadge(entry.status),
            ),
            el('p', { className: 'chooser__card-desc' }, translateDescription(entry.description)),
            el(
              'span',
              { className: 'chooser__card-meta' },
              `${categoryLabel(entry.category)} · ${hasLivePreview(entry.slug) ? msg('liveDemo') : msg('referenceOnly')}`,
            ),
          ),
        ),
      )

      const tipBox = el(
        'aside',
        { className: 'chooser__tip' },
        el('strong', null, `${msg('tipHeading')}: `),
        pickText(resolved.tip, locale),
      )

      const moreSection =
        resolved.moreInCategory.length > 0
          ? el(
              'section',
              { className: 'chooser__more' },
              el('h3', { className: 'chooser__more-title' }, msg('moreInCategory')),
              el('p', { className: 'chooser__more-hint' }, msg('moreHint')),
              el(
                'div',
                { className: 'chooser__chips' },
                ...resolved.moreInCategory.map(entry =>
                  el('a', { className: 'chooser__chip', href: `#${entry.slug}` }, entry.name),
                ),
              ),
            )
          : null

      stageBox.append(
        el(
          'section',
          { className: 'chooser__result' },
          resultHeading,
          el('p', { className: 'chooser__reason' }, pickText(resolved.reason, locale)),
          primaryGrid,
          tipBox,
          moreSection,
        ),
      )

      if (announce) {
        liveRegion.textContent = msg('announcedResult', { count: resolved.primary.length })
        resultHeading.focus({ preventScroll: true })
      }
    }
  }

  container.append(
    el(
      'article',
      { className: 'chooser-page' },
      el(
        'header',
        { className: 'chooser__header' },
        el('a', { className: 'getting-started-link', href: '#' }, `← ${msg('backHome')}`),
        el('h1', { className: 'chooser__title' }, msg('title')),
        el('p', { className: 'chooser__intro' }, msg('intro')),
      ),
      trailBox,
      stageBox,
      liveRegion,
    ),
  )

  renderStage(false)
}
