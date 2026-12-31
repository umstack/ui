<script lang="ts">
  import { untrack } from 'svelte'
  import { TagInput } from '../src/tag-input.js'
  import type { TagInputContractProps } from '../../core/test-support/tag-input-contract.js'

  let { initial }: { initial: TagInputContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: TagInputContractProps) {
    current = next
  }
</script>

<form>
  <TagInput {...current} />
</form>
