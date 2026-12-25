import { focusAfterUpdate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, setAttributes } from '../web-screen'
import { describeOnboarding, loadOnboarding, onboardingTexts, restartOnboarding, setStep, startOnboarding, type OnboardingState, type OnboardingStep } from './onboarding'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountOnboardingScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadOnboarding }: ScreenProps<OnboardingStep[]> = {}): () => void {
  const texts = onboardingTexts[locale]
  const level = nextLevel(headingLevel)
  const chip = (text: string, color?: string) => node('um-chip', { size: 'sm', variant: 'flat', color }, text)
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let state = startOnboarding(data)
      const progress = node('um-progress', { label: texts.progress, 'show-value-label': true })
      const result = node('div', { role: 'status' })

      const rows = state.steps.map(({ id, title, text, action, href }) => {
        const done = node<HTMLElement & { checked: boolean }>('um-checkbox', { 'line-through': true }, title)
        const chips = node('span', { class: 'screen-row' })
        const link = button(action, { size: 'sm', href })
        const skipLabel = document.createTextNode('')
        const skip = button(skipLabel, { size: 'sm', variant: 'light' }, () => {
          const status = state.steps.find(step => step.id === id)?.status
          show(setStep(state, id, status === 'skipped' ? 'open' : 'skipped'))
        })
        onDetail<{ checked: boolean }>(done, 'um-change', ({ checked }) => show(setStep(state, id, checked ? 'done' : 'open')))
        const actions = node('div', { class: 'screen-row' }, link, skip)
        const element = node('li', {},
          node('div', { class: 'screen-stack' },
            node('div', { class: 'screen-row' }, done, chips),
            node('p', { class: 'screen-text' }, text)),
          actions)

        const update = (step: OnboardingStep, isNext: boolean) => {
          const skipped = step.status === 'skipped'
          setAttributes(element, { 'aria-current': isNext && 'step' })
          done.checked = step.status === 'done'
          chips.replaceChildren(
            ...(isNext ? [chip(texts.next, 'primary')] : []),
            ...(step.optional ? [chip(skipped ? texts.skipped : texts.optional)] : []))
          // The buttons that stay are not moved, so they keep the focus.
          if (step.status !== 'open') link.remove()
          else if (!link.isConnected) actions.prepend(link)
          skipLabel.data = skipped ? texts.restore : texts.skip
          setAttributes(skip, { 'aria-label': skipped ? texts.restoreOf(title) : texts.skipOf(title) })
          if (!step.optional || step.status === 'done') skip.remove()
          else if (!skip.isConnected) actions.append(skip)
        }
        return { element, update }
      })

      const show = (next: OnboardingState) => {
        state = next
        const view = describeOnboarding(state, locale)
        frame.setMessage(state.message)
        setAttributes(progress, { value: String(view.percent), 'value-label': view.progress })
        result.replaceChildren(...(view.finished ? [node('um-card', {}, node('um-card-body', {}, node('div', { class: 'screen-stack' },
          heading(level, view.finished.title),
          node('p', {}, view.finished.text))))] : []))
        state.steps.forEach((step, index) => rows[index]?.update(step, step.id === view.next))
      }
      const steps = heading(level, texts.steps, { class: 'screen-heading', tabindex: '-1', 'data-focus': true })
      const root = node('div', { class: 'screen-stack' },
        progress, result, steps,
        node('ol', { class: 'screen-list' }, ...rows.map(({ element }) => element)),
        node('div', { class: 'screen-row' }, button(texts.again, { variant: 'light' }, () => {
          show(restartOnboarding(state, locale))
          focusAfterUpdate(() => root, '[data-focus]')
        })))
      show(state)
      return [root]
    },
  })
  return frame.remove
}
