<script lang="ts">
  import { untrack } from 'svelte'
  import type { FeatureHintOptions, ProductTourOptions } from '@umstack/core'
  import { FeatureHint, ProductTour } from '../src/product-tour.js'

  let { initial, hint }: { initial: ProductTourOptions & FeatureHintOptions; hint: boolean } = $props()
  let current = $state.raw(untrack(() => initial))

  export function update(next: ProductTourOptions & FeatureHintOptions) {
    current = next
  }
</script>

<!-- The setter ignores requests, so only `update` changes the owner's value. -->
{#if hint}
  <FeatureHint {...current} bind:open={() => current.open, () => {}} />
{:else}
  <ProductTour {...current} bind:open={() => current.open, () => {}} />
{/if}
