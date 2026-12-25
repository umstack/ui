import { describe, expect, it } from 'vitest'
import { FormWizardState, type FormWizardStep } from '../form-wizard.js'

function createMemoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
    dump: () => data,
  }
}

const steps: FormWizardStep[] = [
  { id: 'profile', title: 'Профіль' },
  { id: 'address', title: 'Адреса', optional: true },
  { id: 'confirm', title: 'Підтвердження' },
]

describe('FormWizardState', () => {
  it('enforces linear validation per step and jumps to the first failing step on submit', () => {
    const state = new FormWizardState('fw-1', {
      steps,
      validateStep: (stepId, values) => {
        if (stepId === 'profile' && !values.fullName?.trim()) return ['Введіть ПІБ.']
        if (stepId === 'confirm' && values.agree !== 'yes') return ['Погодьтеся з умовами.']
        return undefined
      },
    })

    // Cannot advance past step 1 with missing fullName
    const blocked = state.goNext()
    expect(blocked).toEqual({ changed: false, blocked: true, stepId: 'profile' })
    expect(state.view.steps[0]!.errors).toEqual(['Введіть ПІБ.'])

    // Fix step 1 and advance
    state.updateFieldValue('fullName', 'Олена Коваль')
    expect(state.view.steps[0]!.errors).toEqual([])
    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'address' })
    expect(state.view.steps[0]!.completed).toBe(true)

    // Advance to confirm, then break step 1 and submit -> jumps back to profile
    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'confirm' })
    state.updateFieldValue('fullName', '')
    const submission = state.submitAll({})
    expect(submission).toEqual({ valid: false, firstInvalidStep: 'profile' })
    expect(state.view.activeStep).toBe('profile')
    expect(state.view.steps[0]!.errorCount).toBe(1)
    expect(state.view.steps[2]!.errorCount).toBe(1)
  })

  it('saves, detects, restores, discards, and clears drafts on completion without failing on corrupt storage', () => {
    const storage = createMemoryStorage()
    const first = new FormWizardState('fw-2', { steps, draftKey: 'enrollment', draftStorage: storage })
    first.updateFieldValue('fullName', 'Тарас Шевченко')
    first.goNext()
    expect(storage.dump().size).toBe(1)

    // New wizard instance detects existing draft and offers restore
    const second = new FormWizardState('fw-3', { steps, draftKey: 'enrollment', draftStorage: storage })
    expect(second.view.draftAvailable).toBe(true)
    const restored = second.restoreDraft()
    expect(restored?.values.fullName).toBe('Тарас Шевченко')
    expect(second.view.activeStep).toBe('address')
    expect(second.view.draftAvailable).toBe(false)

    // Completing wizard clears draft
    expect(second.submitAll({}).valid).toBe(true)
    expect(storage.dump().size).toBe(0)

    // Corrupt JSON in storage is ignored safely
    storage.setItem('umstack:wizard-draft:broken', '{not-json')
    const third = new FormWizardState('fw-4', { steps, draftKey: 'broken', draftStorage: storage })
    expect(third.view.draftAvailable).toBe(false)
  })

  it('handles disabled steps, non-linear jumps, and external stepErrors', () => {
    const withDisabled: FormWizardStep[] = [
      { id: 'one', title: 'One' },
      { id: 'two', title: 'Two', disabled: true },
      { id: 'three', title: 'Three' },
    ]
    const state = new FormWizardState('fw-5', {
      steps: withDisabled,
      linear: false,
      stepErrors: { three: ['Server rejected'] },
    })
    expect(state.goNext()).toEqual({ changed: true, blocked: false, stepId: 'three' })
    expect(state.view.steps[2]!.errors).toEqual(['Server rejected'])
  })
})
