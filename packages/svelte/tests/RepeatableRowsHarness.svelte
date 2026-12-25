<script lang="ts">
  import { untrack } from 'svelte'
  import { repeatableControl } from '@umstack/core'
  import { RepeatableRows, type RepeatableRowView } from '../src/repeatable-rows.js'
  import type { RepeatableRowsContractProps } from '../../core/test-support/repeatable-rows-contract.js'

  let { initial, ownContent = false }: { initial: RepeatableRowsContractProps; ownContent?: boolean } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: RepeatableRowsContractProps) {
    current = next
  }
</script>

{#snippet rowContent(row: RepeatableRowView)}
  <textarea {...repeatableControl(row, 'bio')} aria-label="Biography"></textarea>
  <input type="checkbox" value="yes" {...repeatableControl(row, 'lead')} aria-label="Leads the team" />
  <output>{row.values.bio}</output>
{/snippet}

<form>
  <RepeatableRows {...current} renderRow={ownContent ? rowContent : undefined} />
</form>
