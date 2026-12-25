<script lang="ts">
  import { untrack } from 'svelte'
  import { MaskedInput } from '../src/masked-input.js'
  import type { MaskedInputContractProps } from '../../core/test-support/masked-input-contract.js'

  let { initial }: { initial: MaskedInputContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: MaskedInputContractProps) {
    current = next
  }
</script>

<form>
  <MaskedInput {...current} />
</form>
