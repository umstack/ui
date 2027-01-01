<script lang="ts">
  import { untrack } from 'svelte'
  import type { EditableTextOptions } from '@umstack/core'
  import { EditableText } from '../src/editable-text.js'

  let { initial }: { initial: EditableTextOptions } = $props()
  let current = $state.raw(untrack(() => initial))
  export function update(next: EditableTextOptions) { current = { ...current, ...next } }
</script>

<EditableText {...current} />
