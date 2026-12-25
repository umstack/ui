<script lang="ts">
  import { untrack } from 'svelte'
  import { PhoneField } from '../src/phone-field.js'
  import type { PhoneFieldContractProps } from '../../core/test-support/phone-field-contract.js'

  let { initial }: { initial: PhoneFieldContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: PhoneFieldContractProps) {
    current = next
  }
</script>

<form>
  <PhoneField {...current} />
</form>
