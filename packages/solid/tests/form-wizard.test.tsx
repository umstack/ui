import { createSignal, flush } from 'solid-js'
import { render } from '@solidjs/web'
import { defaultWizardSteps, formWizardContract } from '../../core/test-support/form-wizard-contract.js'
import { FormWizard } from '../src/form-wizard.js'

formWizardContract('Solid', (host, initial) => {
  const [props, setProps] = createSignal({ ...initial })
  const destroy = render(() => (
    <FormWizard {...props()} steps={props().steps ?? defaultWizardSteps}>
      <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
      <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
    </FormWizard>
  ), host)
  const settle = async () => {
    flush()
    await Promise.resolve()
    flush()
  }
  return {
    update: async next => {
      setProps(() => ({ ...next }))
      await settle()
    },
    flush: settle,
    destroy,
  }
})
