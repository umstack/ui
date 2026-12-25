<script lang="ts">
  import type { ViewNode } from '@umstack/core'

  // Written once. Later the core controller owns this content.
  let { nodes }: { nodes: readonly ViewNode[] } = $props()
</script>

{#snippet content(children: readonly ViewNode[])}{#each children as node}{#if typeof node === 'string'}{node}{:else if node.children.length === 0}<svelte:element this={node.tag} {...node.attributes} />{:else}<svelte:element this={node.tag} {...node.attributes}>{@render content(node.children)}</svelte:element>{/if}{/each}{/snippet}
{@render content(nodes)}
