<script lang="ts">
  import { untrack } from 'svelte'
  import { CascadingSelect } from '../src/cascading-select.js'
  import type { CascadingSelectContractProps } from '../../core/test-support/cascading-select-contract.js'

  let { initial }: { initial: CascadingSelectContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: CascadingSelectContractProps) {
    current = next
  }
</script>

<form>
  <CascadingSelect {...current} />
</form>
