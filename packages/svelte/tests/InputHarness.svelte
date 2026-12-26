<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte'
  import Input from '../src/Input.svelte'

  type InputProps = ComponentProps<typeof Input>
  let { initial }: { initial: InputProps } = $props()
  let options = $state(untrack(() => ({ ...initial })))
  let value = $state(untrack(() => initial.value ?? ''))

  export function update(next: Partial<InputProps>) {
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
  <Input {...options} bind:value />
</form>
