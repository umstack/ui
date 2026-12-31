import { act, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { defaultWizardSteps, formWizardContract } from '../../core/test-support/form-wizard-contract.js'
import { FormWizard } from '../src/form-wizard.js'

const testGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
const runAct = async (fn: () => void | Promise<void>) => {
  testGlobal.IS_REACT_ACT_ENVIRONMENT = true
  try {
    await act(fn)
  } finally {
    delete testGlobal.IS_REACT_ACT_ENVIRONMENT
  }
}

formWizardContract('React', async (host, initial) => {
  const root = createRoot(host)
  const update = (props: typeof initial) => runAct(async () => {
    root.render(
      <StrictMode>
        <FormWizard {...props} steps={props.steps ?? defaultWizardSteps}>
          <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
          <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
        </FormWizard>
      </StrictMode>,
    )
  })
  await update(initial)
  return {
    update,
    flush: () => runAct(async () => { await Promise.resolve() }),
    destroy: () => runAct(async () => { root.unmount() }),
  }
})

it('renders FormWizard on the server', () => {
  const html = renderToString(
    <FormWizard steps={defaultWizardSteps} label="Signup">
      <div data-wizard-step="account"><input name="fullName" /></div>
      <div data-wizard-step="details"><input name="city" /></div>
    </FormWizard>,
  )
  expect(html).toContain('aria-current="step"')
  expect(html).toContain('Account')
})
