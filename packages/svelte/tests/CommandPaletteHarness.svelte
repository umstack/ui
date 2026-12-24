<script lang="ts">
  import { untrack } from 'svelte'
  import { CommandPalette } from '../src/command-palette.js'
  import type { CommandPaletteContractProps } from '../../core/test-support/command-palette-contract.js'

  let { initial }: { initial: CommandPaletteContractProps } = $props()
  let current = $state.raw(untrack(() => initial))

  export function update(next: CommandPaletteContractProps) {
    current = next
  }
</script>

<!-- The setter ignores requests, so only `update` changes a controlled palette. -->
<CommandPalette {...current} bind:open={() => current.open, () => {}} />
