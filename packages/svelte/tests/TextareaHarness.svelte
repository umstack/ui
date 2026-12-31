<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte'
  import Textarea from '../src/Textarea.svelte'

  type TextareaProps = ComponentProps<typeof Textarea>
  let { initial }: { initial: TextareaProps } = $props()
  let options = $state(untrack(() => ({ ...initial })))
  let value = $state(untrack(() => initial.value ?? ''))

  export function update(next: Partial<TextareaProps>) {
    options = { ...options, ...next }
  }
  export function setValue(next: string) {
    value = next
  }
  export function getValue() {
    return value
  }
</script>

<form>
  <Textarea {...options} bind:value />
</form>
