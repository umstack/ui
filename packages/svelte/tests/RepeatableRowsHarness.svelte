<script lang="ts">
  import { untrack } from 'svelte'
  import { RepeatableRows } from '../src/repeatable-rows.js'
  import type { RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'

  let { initial }: { initial: RepeatableRowsContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: RepeatableRowsContractProps) {
    current = next
  }
</script>

<form>
  <RepeatableRows {...current} />
</form>
