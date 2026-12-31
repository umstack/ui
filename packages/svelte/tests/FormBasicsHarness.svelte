<script lang="ts">
  import { untrack, type Component } from 'svelte'

  let { Comp, initial }: { Comp: Component<any>; initial: Record<string, unknown> } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: Record<string, unknown>) {
    current = next
  }
</script>

<form>
  <Comp {...current} />
</form>
