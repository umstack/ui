<script lang="ts">
  import { untrack } from 'svelte'
  import { MoneyField } from '../src/money-field.js'
  import type { MoneyFieldContractProps } from '../../core/test-support/money-field-contract.js'

  let { initial }: { initial: MoneyFieldContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: MoneyFieldContractProps) {
    current = next
  }
</script>

<form>
  <MoneyField {...current} />
</form>
