<script lang="ts">
  import { untrack } from 'svelte'
  import { TextEditor } from '../src/text-editor.js'
  import type { TextEditorContractProps } from '../../core/test-support/text-editor-contract.js'

  let { initial }: { initial: TextEditorContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: TextEditorContractProps) {
    current = next
  }
</script>

<form>
  <TextEditor {...current} />
</form>
