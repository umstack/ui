<script lang="ts">
  import '@umstack/core/css'
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<main style="max-width: 42rem; margin: 2rem auto; padding: 0 1rem;">
  {@render children()}
</main>
