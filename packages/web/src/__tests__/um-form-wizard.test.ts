import { afterEach, beforeAll, expect, it } from 'vitest'
import { defaultWizardSteps, formWizardContract, type FormWizardContractProps } from '../../../core/test-support/form-wizard-contract.js'
import { UmFormWizard } from '../elements/um-form-wizard.js'
import type { FormWizardDraft, FormWizardValues } from '@umstack/core'

beforeAll(() => {
  if (!customElements.get('um-form-wizard')) customElements.define('um-form-wizard', UmFormWizard)
})
afterEach(() => document.body.replaceChildren())

function apply(el: UmFormWizard, props: FormWizardContractProps) {
  el.steps = props.steps ?? defaultWizardSteps
  el.defaultValues = props.defaultValues
  el.stepErrors = props.stepErrors
  el.validateStep = props.validateStep
  el.draftStorage = props.draftStorage
  el.labels = props.labels
  if (props.activeStep !== undefined) el.setAttribute('active-step', props.activeStep)
  else el.removeAttribute('active-step')
  if (props.defaultActiveStep !== undefined) el.setAttribute('default-active-step', props.defaultActiveStep)
  else el.removeAttribute('default-active-step')
  if (props.draftKey !== undefined) el.setAttribute('draft-key', props.draftKey)
  else el.removeAttribute('draft-key')
  if (props.action !== undefined) el.setAttribute('action', props.action)
  else el.removeAttribute('action')
  if (props.linear === false) el.setAttribute('linear', 'false')
  else el.removeAttribute('linear')
  if (props.label !== undefined) el.setAttribute('label', props.label)
  else el.removeAttribute('label')
  if (props.disabled) el.setAttribute('disabled', '')
  else el.removeAttribute('disabled')
  if (props.readOnly) el.setAttribute('readonly', '')
  else el.removeAttribute('readonly')
}

formWizardContract('Web', (host, initial) => {
  let current = initial
  const el = document.createElement('um-form-wizard') as UmFormWizard
  el.innerHTML = `
    <div data-wizard-step="account"><label>Full name <input name="fullName" required></label></div>
    <div data-wizard-step="details"><label>City <input name="city" required></label></div>
  `
  el.addEventListener('um-step-change', event => {
    current.onActiveStepChange?.((event as CustomEvent<{ activeStep: string }>).detail.activeStep)
  })
  el.addEventListener('um-values-change', event => {
    current.onValuesChange?.((event as CustomEvent<{ values: FormWizardValues }>).detail.values)
  })
  el.addEventListener('um-complete', event => {
    current.onComplete?.((event as CustomEvent<{ values: FormWizardValues }>).detail.values)
  })
  el.addEventListener('um-draft-restore', event => {
    current.onDraftRestore?.((event as CustomEvent<{ draft: FormWizardDraft }>).detail.draft)
  })
  el.addEventListener('um-draft-discard', () => {
    current.onDraftDiscard?.()
  })
  apply(el, initial)
  host.append(el)
  return {
    update(next) {
      apply(el, next)
      current = next
    },
    flush: () => Promise.resolve(),
    destroy: () => host.replaceChildren(),
  }
}, { controlled: false })

it('reads its steps from markup, and takes values, storage, and a step after it is on the page', () => {
  document.body.innerHTML = `<um-form-wizard steps='[{"id":"account","title":"Account"},{"id":"details","title":"Details"}]'>
    <div data-wizard-step="account"><input name="fullName"></div><div data-wizard-step="details"><input name="city"></div></um-form-wizard>`
  const el = document.querySelector('um-form-wizard') as UmFormWizard
  expect(el.querySelectorAll('.form-wizard-step')).toHaveLength(2)
  const field = el.querySelector<HTMLInputElement>('[name="fullName"]')!
  el.defaultValues = { fullName: 'Олена' }
  expect(field.value).toBe('Олена')
  el.values = { fullName: 'Ірина', city: 'Київ' }
  expect(field.value).toBe('Ірина')

  // The attribute moves the form, and its buttons still work afterwards.
  el.setAttribute('active-step', 'details')
  expect(el.activeStep).toBe('details')
  el.querySelector<HTMLButtonElement>('[data-wizard-action="previous"]')!.click()
  expect(el.activeStep).toBe('account')

  // Moving the element in the page keeps the answers, and connects its events once.
  const seen: unknown[] = []
  el.addEventListener('um-values-change', event => seen.push((event as CustomEvent).detail.values))
  document.body.append(document.createElement('section'))
  document.querySelector('section')!.append(el)
  field.value = 'Марія'
  field.dispatchEvent(new Event('input', { bubbles: true }))
  expect(seen).toEqual([{ fullName: 'Марія', city: 'Київ' }])
})
