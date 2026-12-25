import { createRoot } from '@remix-run/component'
import { defaultWizardSteps, formWizardContract, type FormWizardContractProps } from '../../../core/test-support/form-wizard-contract.js'
import { FormWizard } from '../form-wizard.js'

formWizardContract('Remix', (host, initial) => {
  const root = createRoot(host)
  const update = (props: FormWizardContractProps) => {
    root.render(
      <FormWizard {...props} steps={props.steps ?? defaultWizardSteps}>
        <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
        <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
      </FormWizard>,
    )
    root.flush()
  }
  update(initial)
  return {
    update,
    flush: async () => { await Promise.resolve(); root.flush() },
    destroy: () => root.dispose(),
  }
})
