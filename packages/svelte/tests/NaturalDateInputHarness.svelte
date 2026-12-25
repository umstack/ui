<script lang="ts">
  import { untrack } from 'svelte'
  import { NaturalDateInput } from '../src/natural-date-input.js'
  import type { NaturalDateInputContractProps } from '../../core/test-support/natural-date-input-contract.js'

  let { initial }: { initial: NaturalDateInputContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: NaturalDateInputContractProps) {
    current = next
  }
</script>

<form>
  <NaturalDateInput {...current} />
</form>
