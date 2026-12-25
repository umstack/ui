import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SurveyGridOptions } from '../src/survey-grid.js'

export interface SurveyGridContractProps
  extends Omit<SurveyGridOptions, 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby'> {
  onValueChange?: (value: Record<string, string>) => void
}

export interface SurveyGridHarness {
  update(props: SurveyGridContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

const sampleScale = [
  { value: '1', label: 'Disagree' },
  { value: '2', label: 'Neutral' },
  { value: '3', label: 'Agree' },
]
const sampleQuestions = [
  { id: 'clarity', label: 'Goals were clear' },
  { id: 'pace', label: 'Pace felt right' },
]

export function surveyGridContract(
  name: string,
  mount: (host: HTMLElement, props: SurveyGridContractProps) => SurveyGridHarness | Promise<SurveyGridHarness>,
  { controlled = true } = {},
) {
  describe(`${name} SurveyGrid`, () => {
    let host: HTMLElement
    let app: SurveyGridHarness | undefined

    const start = async (props: SurveyGridContractProps) => {
      app = await mount(host, props)
      await app.flush()
      return app
    }
    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }
    const form = () => host.querySelector('form')!
    const radioFor = (qid: string, val: string) =>
      host.querySelector<HTMLInputElement>(`.survey-grid-radio[data-question-id="${qid}"][value="${val}"]`)!

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      host = document.createElement('div')
      document.body.append(host)
    })
    afterEach(async () => {
      await app?.destroy()
      app = undefined
      document.body.replaceChildren()
      vi.useRealTimers()
    })

    it('renders accessible native radios per question, validates required rows, and submits FormData', async () => {
      await start({ name: 'survey', label: 'Course feedback', questions: sampleQuestions, scale: sampleScale, required: true })
      expect(radioFor('clarity', '3').getAttribute('aria-label')).toBe('Goals were clear: Agree')
      expect(form().checkValidity()).toBe(false)

      radioFor('clarity', '3').click()
      await settle()
      expect(form().checkValidity()).toBe(false)

      radioFor('pace', '2').click()
      await settle()
      expect(form().checkValidity()).toBe(true)
      const data = new FormData(form())
      expect([data.get('survey[clarity]'), data.get('survey[pace]')]).toEqual(['3', '2'])

      form().reset()
      await settle()
      expect(radioFor('clarity', '3').checked).toBe(false)
    })

    it.runIf(controlled)('respects controlled answers', async () => {
      const onValueChange = vi.fn()
      const props: SurveyGridContractProps = {
        name: 'survey', label: 'Feedback', questions: sampleQuestions, scale: sampleScale, value: { clarity: '1' }, onValueChange,
      }
      const view = await start(props)
      radioFor('clarity', '3').click()
      await settle()
      expect(onValueChange).toHaveBeenCalledWith({ clarity: '3' })
      expect(radioFor('clarity', '1').checked).toBe(true)

      await view.update({ ...props, value: { clarity: '3' } })
      await settle()
      expect(radioFor('clarity', '3').checked).toBe(true)
    })

    it('names the unanswered questions, keeps the focus, and accepts questions that arrive later', async () => {
      const props: SurveyGridContractProps = { name: 'survey', label: 'Feedback', questions: [], scale: [], defaultValue: { clarity: '2' }, required: true }
      const view = await start(props)
      await view.update({ ...props, questions: sampleQuestions, scale: sampleScale })
      await settle()
      expect(radioFor('clarity', '2').checked).toBe(true)
      expect(form().checkValidity()).toBe(false)
      await settle()
      const error = () => host.querySelector('.survey-grid-error')!.textContent
      expect(error()).toContain('Pace felt right')
      expect(error()).not.toContain('Goals were clear')

      const radio = radioFor('pace', '1')
      radio.focus()
      radio.click()
      await settle()
      expect([radioFor('pace', '1') === radio, document.activeElement === radio, error()]).toEqual([true, true, ''])
    })

    it('does not block a form that the person may only read', async () => {
      await start({ name: 'survey', label: 'Feedback', questions: sampleQuestions, scale: sampleScale, required: true, readOnly: true })
      expect(form().checkValidity()).toBe(true)
    })
  })
}
