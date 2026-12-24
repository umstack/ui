<script lang="ts">
  import RadioGroup from '../src/RadioGroup.svelte'
  import Radio from '../src/Radio.svelte'

  interface Props {
    name?: string
    value?: string
  }

  let { name, value = $bindable('a') }: Props = $props()
</script>

<form>
  <RadioGroup {name} bind:value>
    <Radio value="a">A</Radio>
    <Radio value="b">B</Radio>
  </RadioGroup>
  <RadioGroup>
    <Radio value="x">X</Radio>
    <Radio value="y">Y</Radio>
  </RadioGroup>
</form>
