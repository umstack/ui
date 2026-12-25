<script lang="ts">
  import { untrack } from 'svelte'
  import { SignaturePad } from '../src/signature-pad.js'
  import type { SignaturePadContractProps } from '../../core/test-support/signature-pad-contract.js'

  let { initial }: { initial: SignaturePadContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: SignaturePadContractProps) {
    current = next
  }
</script>

<form>
  <SignaturePad {...current} />
</form>
