<script lang="ts">
  import { untrack } from 'svelte'
  import type { DiffViewerOptions } from '@umstack/core'
  import { DiffViewer } from '../src/diff-viewer.js'
  let { initial }: { initial: DiffViewerOptions } = $props()
  let current: DiffViewerOptions = $state.raw(untrack(() => initial))
  export function update(next: Partial<DiffViewerOptions>) { current = { ...current, ...next } }
</script>

<DiffViewer {...current} />
