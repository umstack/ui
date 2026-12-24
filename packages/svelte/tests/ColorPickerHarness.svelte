<script lang="ts">
  import { untrack } from 'svelte'
  import { ColorPicker } from '../src/color-picker.js'
  import type { ColorPickerContractProps } from '../../core/test-support/color-picker-contract.js'

  let { initial }: { initial: ColorPickerContractProps } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: ColorPickerContractProps) {
    current = next
  }
</script>

<form>
  <ColorPicker {...current} />
</form>
