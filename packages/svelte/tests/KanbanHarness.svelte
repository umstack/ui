<script lang="ts">
  import { untrack } from 'svelte'
  import { Kanban } from '../src/kanban.js'
  import type { KanbanTestProps } from '../../core/test-support/kanban-contract.js'

  let { initial = {}, custom = false }: { initial?: KanbanTestProps; custom?: boolean } = $props()
  let options: KanbanTestProps = $state.raw(untrack(() => ({ ...initial })))
  const columns = $state([{ value: 'a', label: 'A', cards: [{ value: 'x', label: 'X' }] }])
  export function update(next: Partial<KanbanTestProps>) { options = { ...options, ...next } }
  export function edit() { columns[0]!.cards.push({ value: 'y', label: 'Y' }) }
</script>

{#if custom}
  <Kanban {columns} class="wide" id="work">
    {#snippet renderCard(card)}<strong>{card.label}</strong>{/snippet}
  </Kanban>
{:else}
  <Kanban {...options} />
{/if}
