<script lang="ts">
  import { untrack } from 'svelte'
  import { TreeView } from '../src/tree-view.js'
  import type { TreeViewTestProps } from '../../core/test-support/tree-view-contract.js'
  import type { TreeItem } from '../src/tree-view.js'

  let { initial = {}, bound = false }: { initial?: TreeViewTestProps; bound?: boolean } = $props()
  let options: TreeViewTestProps = $state.raw(untrack(() => ({ ...initial })))
  const children: TreeItem[] = $state([{ value: 'b', label: 'B' }])
  const items = $state([{ value: 'a', label: 'A', children }])
  let expanded: string[] = $state([])
  let selected: string[] | undefined = $state()
  const controlled = $derived.by(() => {
    const { expandedKeys, selectedKeys, ...rest } = options
    return { rest, expandedKeys: expandedKeys && [...expandedKeys], selectedKeys: selectedKeys && [...selectedKeys] }
  })
  export function update(next: Partial<TreeViewTestProps>) { options = { ...options, ...next } }
  export function edit() {
    children.push({ value: 'c', label: 'C' })
    children[0]!.label = 'Renamed'
  }
</script>

{#if bound}
  <TreeView {items} selectionMode="single" class="wide" bind:expandedKeys={expanded} bind:selectedKeys={selected}>
    {#snippet renderItem(item, row)}<strong>{item.label} {row.level}</strong>{/snippet}
  </TreeView>
  <output>{expanded.join()}|{selected?.join()}</output>
{:else}
  <!-- A function binding lets the owner refuse a change. -->
  <TreeView
    {...controlled.rest}
    bind:expandedKeys={() => controlled.expandedKeys, () => {}}
    bind:selectedKeys={() => controlled.selectedKeys, () => {}}
  />
{/if}
