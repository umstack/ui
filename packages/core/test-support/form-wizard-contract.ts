import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FormWizardDraft, FormWizardOptions, FormWizardStep } from '../src/form-wizard.js'

export interface FormWizardContractProps extends Omit<FormWizardOptions, 'steps'> {
  steps?: readonly FormWizardStep[]
  onActiveStepChange?: (stepId: string) => void
  onValuesChange?: (values: Record<string, string>) => void
  onComplete?: (values: Record<string, string>) => void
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
      const completed: Record<string, string>[] = []
      await start({
        label: 'Registration',
        onComplete: values => completed.push(values),
      })

      expect(stepBtn('account').getAttribute('aria-current')).toBe('step')
      expect(panel('account').hidden).toBe(false)
      expect(panel('details').hidden).toBe(true)

      // Next fails while required fullName is empty
      actionBtn('next').click()
      await settle()
      expect(panel('account').hidden).toBe(false)
      expect(host.querySelector('.form-wizard-step[data-error="true"]')).not.toBeNull()
      expect(host.querySelector('.form-wizard-errors')?.hasAttribute('hidden')).toBe(false)

      // Fill fullName and advance
      const nameInput = inputByName('fullName')
      nameInput.value = 'Олена Коваль'
      nameInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()

      actionBtn('next').click()
      await settle()
      expect(stepBtn('details').getAttribute('aria-current')).toBe('step')
      expect(panel('account').hidden).toBe(true)
      expect(panel('details').hidden).toBe(false)

      // Submit fails while city is empty
      host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
      await settle()
      expect(completed).toEqual([])
      expect(host.querySelector('.form-wizard-errors')?.hasAttribute('hidden')).toBe(false)

      // Fill city and submit
      const cityInput = inputByName('city')
      cityInput.value = 'Київ'
      cityInput.dispatchEvent(new Event('input', { bubbles: true }))
      await settle()
      host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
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
      actionBtn('next').click()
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
      host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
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

    if (controlled) {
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
