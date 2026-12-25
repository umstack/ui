<script lang="ts">
  import Select from '../src/Select.svelte'
  import Progress from '../src/Progress.svelte'
  import ProgressCircle from '../src/ProgressCircle.svelte'
  let value = $state<string | undefined>()
  let styledPicker = $state(false)
  export function stylePicker() { styledPicker = true }
  export function getValue() { return value }
  const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]
</script>
<form>
  <Select bind:value defaultValue="a" name="choice" label="Choice" {options} {styledPicker} />
  <Progress value={50} /><ProgressCircle value={75} />
</form>
