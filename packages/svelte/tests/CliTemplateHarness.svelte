<script lang="ts">
  import { untrack, type Component } from 'svelte'

  let { Template, initial }: { Template: Component<Record<string, unknown>>; initial: object } = $props()
  let current = $state.raw(untrack(() => initial))

  export function update(next: object) {
    current = next
  }
</script>

<Template {...current} />
