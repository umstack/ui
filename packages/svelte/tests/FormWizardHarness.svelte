<script lang="ts">
  import { untrack } from 'svelte'
  import { FormWizard } from '../src/form-wizard.js'
  import { defaultWizardSteps, type FormWizardContractProps } from '../../core/test-support/form-wizard-contract.js'

  let { initial }: { initial: FormWizardContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: FormWizardContractProps) {
    current = next
  }
</script>

<FormWizard {...current} steps={current.steps ?? defaultWizardSteps}>
  <div data-wizard-step="account"><label>Full name <input name="fullName" required /></label></div>
  <div data-wizard-step="details"><label>City <input name="city" required /></label></div>
</FormWizard>
