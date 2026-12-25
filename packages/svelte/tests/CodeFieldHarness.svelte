<script lang="ts">
  import { untrack } from 'svelte'
  import { CodeField } from '../src/code-field.js'
  import type { CodeFieldContractProps } from '../../core/test-support/code-field-contract.js'

  let { initial }: { initial: CodeFieldContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: CodeFieldContractProps) {
    current = next
  }
</script>

<form>
  <CodeField {...current} />
</form>
