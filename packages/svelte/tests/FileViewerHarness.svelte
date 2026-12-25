<script lang="ts">
  import { untrack } from 'svelte'
  import { FileViewer } from '../src/file-viewer.js'
  import type { FileViewerContractProps } from '../../core/test-support/file-viewer-contract.js'

  let { initial }: { initial: FileViewerContractProps } = $props()
  let current = $state.raw(untrack(() => initial))

  export function update(next: FileViewerContractProps) {
    current = next
  }
</script>

<FileViewer {...current} />
