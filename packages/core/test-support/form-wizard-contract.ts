import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormWizardDraft, FormWizardOptions, FormWizardStep, FormWizardValues } from '../src/form-wizard.js'
import { pressSubmit } from './press-submit.js'

export interface FormWizardContractProps extends Omit<FormWizardOptions, 'steps'> {
  steps?: readonly FormWizardStep[]
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: FormWizardValues) => void
  onComplete?: (values: FormWizardValues) => void
  onDraftRestore?: (draft: FormWizardDraft) => void
  onDraftDiscard?: () => void
}

export interface FormWizardHarness {
  update(props: FormWizardContractProps): void | Promise<void>
  flush(): void | Promise<void>
  destroy(): void | Promise<void>
}

export const defaultWizardSteps: readonly FormWizardStep[] = [
  { id: 'account', title: 'Account' },
  { id: 'details', title: 'Details' },
]

function createMemoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value) },
    removeItem: (key: string) => { map.delete(key) },
    size: () => map.size,
  }
}

/**
 * Shared behavior contract for FormWizard across all seven adapters.
 * Adapters should mount two step panels inside FormWizard:
 * - `[data-wizard-step="account"]` containing `<input name="fullName" required>`
 * - `[data-wizard-step="details"]` containing `<input name="city" required>`
 */
export function formWizardContract(
  adapter: string,
  mount: (host: HTMLElement, props: FormWizardContractProps) => FormWizardHarness | Promise<FormWizardHarness>,
  { controlled = true } = {},
) {
  describe(`${adapter} FormWizard`, () => {
    let host: HTMLElement
    let app: FormWizardHarness | undefined

    const start = async (props: FormWizardContractProps) => {
      app = await mount(host, { steps: defaultWizardSteps, ...props })
      await app.flush()
      return app
    }

    const settle = async () => {
      await app!.flush()
      await vi.advanceTimersByTimeAsync(0)
      await app!.flush()
    }

    const stepBtn = (id: string) => host.querySelector<HTMLButtonElement>(`[data-wizard-step-trigger="${id}"]`)!
    const actionBtn = (action: string) => host.querySelector<HTMLButtonElement>(`[data-wizard-action="${action}"]`)!
    const panel = (id: string) => host.querySelector<HTMLElement>(`[data-wizard-step="${id}"]`)!
    const inputByName = (name: string) => host.querySelector<HTMLInputElement>(`[name="${name}"]`)!
    const form = () => host.querySelector('form')!
    const type = async (name: string, value: string) => {
      inputByName(name).value = value
      inputByName(name).dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
    }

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

    it('validates each step before advancing, shows per-step errors, and submits when all steps pass', async () => {
      const completed: FormWizardValues[] = []
      await start({
        label: 'Registration',
        onComplete: values => completed.push(values),
      })

      expect(stepBtn('account').getAttribute('aria-current')).toBe('step')
      expect(panel('account').hidden).toBe(false)
      expect(panel('details').hidden).toBe(true)

      // Next fails while required fullName is empty
      pressSubmit(actionBtn('next'))
      await settle()
      expect(panel('account').hidden).toBe(false)
      expect(host.querySelector('.form-wizard-step[data-error="true"]')).not.toBeNull()
      expect(host.querySelector('.form-wizard-errors')?.hasAttribute('hidden')).toBe(false)

      // Fill fullName and advance
      const nameInput = inputByName('fullName')
      nameInput.value = 'Олена Коваль'
      nameInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()

      pressSubmit(actionBtn('next'))
      await settle()
      expect(stepBtn('details').getAttribute('aria-current')).toBe('step')
      expect(panel('account').hidden).toBe(true)
      expect(panel('details').hidden).toBe(false)

      // Submit fails while city is empty
      pressSubmit(actionBtn('submit'))
      await settle()
      expect(completed).toEqual([])
      expect(host.querySelector('.form-wizard-errors')?.hasAttribute('hidden')).toBe(false)

      // Fill city and submit
      const cityInput = inputByName('city')
      cityInput.value = 'Київ'
      cityInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      pressSubmit(actionBtn('submit'))
      await settle()
      expect(completed).toEqual([{ fullName: 'Олена Коваль', city: 'Київ' }])
    })

    it('saves a draft, offers restoration on fresh mount, restores values/step, and clears on complete', async () => {
      const storage = createMemoryStorage()
      const restored: FormWizardDraft[] = []
      await start({ draftKey: 'course-reg', draftStorage: storage })

      const nameInput = inputByName('fullName')
      nameInput.value = 'Богдан'
      nameInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      pressSubmit(actionBtn('next'))
      await settle()
      expect(storage.size()).toBe(1)

      // Unmount and remount a new wizard sharing the same storage
      await app!.destroy()
      app = undefined
      document.body.replaceChildren()
      host = document.createElement('div')
      document.body.append(host)

      await start({
        draftKey: 'course-reg',
        draftStorage: storage,
        onDraftRestore: draft => restored.push(draft),
      })
      expect(host.querySelector('.form-wizard-draft-banner')).not.toBeNull()

      actionBtn('restore-draft').click()
      await settle()
      expect(restored.length).toBe(1)
      expect(inputByName('fullName').value).toBe('Богдан')
      expect(stepBtn('details').getAttribute('aria-current')).toBe('step')

      const cityInput = inputByName('city')
      cityInput.value = 'Львів'
      cityInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      pressSubmit(actionBtn('submit'))
      await settle()
      expect(storage.size()).toBe(0)
    })

    it('supports RTL arrow navigation across step triggers', async () => {
      host.dir = 'rtl'
      await start({ linear: false })

      const first = stepBtn('account')
      const second = stepBtn('details')
      first.focus()
      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }))
      await settle()
      expect(document.activeElement).toBe(second)
    })

    it('moves the focus to the first field with a problem, then to the new step, and keeps values on the way back', async () => {
      await start({ validateStep: (step, values) => step === 'account' && values.fullName === 'x' ? { fullName: 'Закоротке імʼя' } : undefined })
      await type('fullName', 'x')
      pressSubmit(actionBtn('next'))
      await settle()
      const field = inputByName('fullName')
      expect(document.activeElement).toBe(field)
      expect(field.getAttribute('aria-invalid')).toBe('true')
      expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toBe('Закоротке імʼя')

      await type('fullName', 'Олена')
      expect(field.hasAttribute('aria-invalid')).toBe(false)
      pressSubmit(actionBtn('next'))
      await settle()
      expect(document.activeElement).toBe(panel('details'))
      actionBtn('previous').click()
      await settle()
      expect(document.activeElement).toBe(panel('account'))
      expect(field.value).toBe('Олена')
    })

    it('treats Enter as the visible button, and submits the fields of all steps to an address', async () => {
      const completed: FormWizardValues[] = []
      let sent: Record<string, FormDataEntryValue> | undefined
      const onSubmit = (event: Event) => {
        if (!event.defaultPrevented) sent = Object.fromEntries(new FormData(event.target as HTMLFormElement))
        event.preventDefault()
      }
      document.addEventListener('submit', onSubmit)
      try {
        await start({ action: '/enrol', onComplete: values => completed.push(values) })
        expect(form().getAttribute('action')).toBe('/enrol')
        expect(form().method).toBe('post')
        // Enter activates the first submit button of the form.
        const defaultButton = () => [...form().elements].find(element => (element as HTMLButtonElement).type === 'submit') as HTMLButtonElement
        await type('fullName', 'Олена')
        pressSubmit(defaultButton())
        await settle()
        expect(panel('details').hidden).toBe(false)
        expect(completed).toEqual([])
        expect(sent).toBeUndefined()

        await type('city', 'Київ')
        pressSubmit(defaultButton())
        await settle()
        expect(sent).toEqual({ fullName: 'Олена', city: 'Київ' })
        expect(completed).toEqual([{ fullName: 'Олена', city: 'Київ' }])
      } finally {
        document.removeEventListener('submit', onSubmit)
      }
    })

    it('never puts a password into a draft, keeps an offered draft while the user types, and removes it on request', async () => {
      const storage = createMemoryStorage()
      const props = { draftKey: 'k', draftStorage: storage }
      const key = 'umstack:wizard-draft:k'
      await start(props)
      const password = document.createElement('input')
      password.type = 'password'
      password.name = 'first'
      panel('account').append(password)
      await type('first', 'hunter2')
      await type('fullName', 'Довге імʼя')
      expect(storage.getItem(key)).toContain('Довге імʼя')
      expect(storage.getItem(key)).not.toContain('hunter2')
      actionBtn('discard-draft').click()
      await settle()
      expect(storage.size()).toBe(0)
      await type('fullName', 'Довге імʼя 2')

      await app!.destroy()
      app = undefined
      host = document.createElement('div')
      document.body.replaceChildren(host)
      await start(props)
      await type('fullName', 'x')
      expect(storage.getItem(key)).toContain('Довге імʼя 2')
      actionBtn('discard-draft').click()
      await settle()
      expect(storage.size()).toBe(0)
      expect(host.contains(document.activeElement)).toBe(true)
    })

    it('goes back to the start values and the first step on a form reset', async () => {
      await start({ defaultValues: { fullName: 'Олена' } })
      expect(inputByName('fullName').value).toBe('Олена')
      await type('fullName', 'Ірина')
      pressSubmit(actionBtn('next'))
      await settle()
      form().reset()
      await settle()
      expect(inputByName('fullName').value).toBe('Олена')
      expect(panel('account').hidden).toBe(false)
    })

    it('locks the fields of a disabled or read-only form, and still shows the steps of a read-only one', async () => {
      await start({ readOnly: true })
      expect(inputByName('fullName').matches(':disabled')).toBe(true)
      pressSubmit(actionBtn('next'))
      await settle()
      expect(panel('details').hidden).toBe(false)
      expect(actionBtn('submit').disabled).toBe(true)
      await app!.update({ steps: defaultWizardSteps, disabled: true })
      await settle()
      expect(stepBtn('account').disabled).toBe(true)
      expect(inputByName('city').matches(':disabled')).toBe(true)
    })

    if (controlled) {
      it('shows only the values that the owner accepts', async () => {
        const requested: FormWizardValues[] = []
        const props = { values: { fullName: 'Олена', city: '' }, onValuesChange: (values: FormWizardValues) => { requested.push(values) } }
        await start(props)
        await type('fullName', 'Ірина')
        expect(requested).toEqual([{ fullName: 'Ірина', city: '' }])
        expect(inputByName('fullName').value).toBe('Олена')
        await app!.update({ steps: defaultWizardSteps, ...props, values: { fullName: 'Марія', city: '' } })
        await settle()
        expect(inputByName('fullName').value).toBe('Марія')
      })

      it('keeps controlled activeStep when owner does not update it', async () => {
        const requested: string[] = []
        await start({
          activeStep: 'account',
          linear: false,
          onActiveStepChange: stepId => requested.push(stepId),
        })

        stepBtn('details').click()
        await settle()
        expect(requested).toEqual(['details'])
        expect(stepBtn('account').getAttribute('aria-current')).toBe('step')
        expect(panel('account').hidden).toBe(false)
      })
    }
  })
}
