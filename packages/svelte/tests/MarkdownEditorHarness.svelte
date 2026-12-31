<script lang="ts">
  import { untrack } from 'svelte'
  import { MarkdownEditor } from '../src/markdown-editor.js'
  import type { MarkdownEditorContractProps } from '../../core/test-support/markdown-editor-contract.js'

  let { initial }: { initial: MarkdownEditorContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: MarkdownEditorContractProps) {
    current = next
  }
</script>

<form>
  <MarkdownEditor {...current} />
</form>
