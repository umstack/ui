import { createIconElement, iconChevronLeft, iconRotateCw } from '@umstack/icons'
import { docsPageTitle } from '../docs-pages'
import { getContentLocale, translateDescription } from '../i18n'
import { registry } from '../registry'
import { clear, el, statusBadge } from '../ui'
import {
  DECISION_QUESTIONS,
  evaluateWizard,
  pickText,
  resolveChoices,
  type DecisionRecommendation,
  type ResolvedChoice,
  type WizardStepRecord,
} from '../which-component-model'
import './which-component.css'

const en = {
  intro: 'Answer two short questions. You will get one component and the cases in which another one is better.',
  backHome: 'Back to catalog',
  step: 'Question {step}',
  restart: 'Start over',
  goBack: 'Previous question',
  yourAnswers: 'Your answers',
  change: 'Change the answer to question {step}: {answer}',
  best: 'Use {name}',
  others: 'Choose another one when',
  tip: 'Tip',
} as const

const uk: Record<keyof typeof en, string> = {
  intro: 'Дайте відповідь на два короткі запитання. Ви побачите один компонент і випадки, коли кращий інший.',
  backHome: 'До каталогу',
  step: 'Запитання {step}',
  restart: 'Почати спочатку',
  goBack: 'Попереднє запитання',
  yourAnswers: 'Ваші відповіді',
  change: 'Змінити відповідь на запитання {step}: {answer}',
  best: 'Вам підійде {name}',
  others: 'Оберіть інший, якщо',
  tip: 'Порада',
}

function msg(key: keyof typeof en, params: Record<string, string | number> = {}): string {
  return (getContentLocale() === 'uk' ? uk : en)[key].replace(/\{(\w+)\}/g, (token, name: string) => String(params[name] ?? token))
}

/** Kept while the site is open, so Back from a component or a change of language returns to the same answer. */
let answers: readonly WizardStepRecord[] = []

export function renderWhichComponent(container: HTMLElement): void {
  clear(container)
  const locale = getContentLocale()
  const trail = el('section', { className: 'chooser__trail', 'aria-label': msg('yourAnswers') })
  const stage = el('div', { className: 'chooser__stage' })

  const update = (next: readonly WizardStepRecord[]) => {
    answers = next
    render()
    // The pressed button is gone. The new heading is focused, so it is also read aloud.
    stage.querySelector('h2')?.focus({ preventScroll: true })
  }
  const button = (className: string, onClick: () => void, ...content: (Node | string)[]) =>
    el('button', { type: 'button', className, onClick }, ...content)

  function questionView(questionId: string, history: readonly WizardStepRecord[]): HTMLElement {
    const question = DECISION_QUESTIONS[questionId]!
    return el('section', { className: 'chooser__question' },
      el('p', { className: 'chooser__step-tag' }, msg('step', { step: history.length + 1 })),
      el('h2', { className: 'chooser__question-title', tabindex: '-1' }, pickText(question.prompt, locale)),
      el('div', { className: 'chooser__options' }, ...question.options.map(option =>
        button('chooser__option', () => update([...history, { questionId, optionId: option.id }]),
          el('span', { className: 'chooser__option-title' }, pickText(option.label, locale)),
          el('span', { className: 'chooser__option-hint' }, pickText(option.hint, locale))))))
  }

  function choiceCard({ entry, when }: ResolvedChoice, best: boolean): HTMLElement {
    return el('a', { className: best ? 'chooser__card chooser__card--best' : 'chooser__card', href: `#${entry.slug}` },
      el('div', { className: 'chooser__card-head' },
        el('span', { className: 'chooser__card-name' }, entry.name),
        statusBadge(entry.status)),
      el('p', { className: 'chooser__card-when' }, pickText(when, locale)),
      el('p', { className: 'chooser__card-desc' }, translateDescription(entry.description)))
  }

  function resultView(recommendation: DecisionRecommendation): HTMLElement {
    const [best, ...others] = resolveChoices(recommendation, registry)
    return el('section', { className: 'chooser__result' },
      el('h2', { className: 'chooser__result-title', tabindex: '-1' }, msg('best', { name: best?.entry.name ?? '' })),
      best ? el('div', { className: 'chooser__cards' }, choiceCard(best, true)) : null,
      recommendation.tip
        ? el('p', { className: 'chooser__tip' }, el('strong', null, `${msg('tip')}: `), pickText(recommendation.tip, locale))
        : null,
      others.length > 0 ? el('h3', { className: 'chooser__others-title' }, msg('others')) : null,
      others.length > 0 ? el('div', { className: 'chooser__cards' }, ...others.map(item => choiceCard(item, false))) : null)
  }

  function render() {
    const { history, currentQuestionId, recommendation } = evaluateWizard(answers)
    clear(trail)
    clear(stage)
    trail.hidden = history.length === 0
    if (history.length > 0) {
      trail.append(
        el('ol', { className: 'chooser__crumbs' }, ...history.map((step, index) => {
          const option = DECISION_QUESTIONS[step.questionId]!.options.find(item => item.id === step.optionId)!
          const answer = pickText(option.label, locale)
          const crumb = button('chooser__crumb-btn', () => update(history.slice(0, index)), answer)
          crumb.setAttribute('aria-label', msg('change', { step: index + 1, answer }))
          return el('li', { className: 'chooser__crumb' }, crumb)
        })),
        el('div', { className: 'chooser__trail-actions' },
          button('chooser__secondary-btn', () => update(history.slice(0, -1)),
            createIconElement(iconChevronLeft, { size: 14, strokeWidth: 1.75 }),
            el('span', null, msg('goBack'))),
          button('chooser__secondary-btn', () => update([]),
            createIconElement(iconRotateCw, { size: 14, strokeWidth: 1.75 }),
            el('span', null, msg('restart')))),
      )
    }
    if (recommendation) stage.append(resultView(recommendation))
    else if (currentQuestionId) stage.append(questionView(currentQuestionId, history))
  }

  container.append(el('article', { className: 'chooser-page' },
    el('header', { className: 'chooser__header' },
      el('a', { className: 'getting-started-link', href: '#' },
        createIconElement(iconChevronLeft, { size: 15, strokeWidth: 1.75 }),
        el('span', null, msg('backHome'))),
      el('h1', { className: 'chooser__title' }, docsPageTitle('which-component')),
      el('p', { className: 'chooser__intro' }, msg('intro'))),
    trail,
    stage))
  render()
}
