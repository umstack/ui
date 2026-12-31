<script lang="ts">
  import type { TabBarContractProps } from '../../core/test-support/tab-bar-contract.js'
  import { TabBar } from '../src/tab-bar.js'

  let { initial }: { initial: TabBarContractProps } = $props()
  let current = $state<TabBarContractProps | undefined>(undefined)

  $effect.pre(() => {
    if (current === undefined) current = { ...initial }
  })

  export function update(next: Partial<TabBarContractProps>) {
    if (current) current = { ...current, ...next }
  }
</script>

{#if current}
  <TabBar {...current} />
{/if}
