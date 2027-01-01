<script lang="ts">
  import { untrack } from 'svelte'
  import { TransferList } from '../src/transfer-list.js'
  import type { TransferListContractProps } from '../../core/test-support/transfer-list-contract.js'

  let { initial }: { initial: TransferListContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: TransferListContractProps) {
    current = next
  }
  export function disable(index: number) {
    current.items[index]!.disabled = true
  }
</script>

<form>
  <TransferList {...current} />
</form>
