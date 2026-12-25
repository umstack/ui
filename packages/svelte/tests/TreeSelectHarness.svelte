<script lang="ts">
  import { untrack } from 'svelte'
  import { TreeSelect } from '../src/tree-select.js'
  import type { TreeSelectContractProps } from '../../core/test-support/tree-select-contract.js'

  let { initial }: { initial: TreeSelectContractProps } = $props()
  let current = $state.raw(untrack(() => initial))
  let bound: string[] | undefined = $state()
  const rest = $derived.by(() => {
    const { selectedKeys: _, ...others } = current
    return others
  })

  export function update(next: TreeSelectContractProps) {
    current = next
  }
</script>

<form>
  {#if current.selectedKeys}
    <!-- A function binding lets the owner refuse a change. -->
    <TreeSelect {...rest} bind:selectedKeys={() => [...current.selectedKeys!], () => {}} />
  {:else}
    <TreeSelect {...rest} bind:selectedKeys={bound} />
  {/if}
</form>
