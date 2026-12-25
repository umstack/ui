<script lang="ts">
  import { untrack } from 'svelte'
  import * as views from './views.js'

  let { name, initial }: { name: keyof typeof views; initial: object } = $props()
  let current = $state.raw(untrack(() => initial))
  export function update(next: object) { current = { ...current, ...next } }
  const View = $derived(views[name] as import('svelte').Component)
</script>

<View {...current} />
