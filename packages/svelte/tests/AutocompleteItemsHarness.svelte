<script lang="ts">
  import { Autocomplete, MultiAutocomplete } from '../src/index.js'

  let items = $state([{ value: 'a', label: 'Apple' }, { value: 'b', label: 'Banana' }])

  export const rename = (index: number, label: string) => { items[index]!.label = label }
  export const replace = (next: { value: string; label: string }[]) => { items = next }
  export const swap = (index: number, item: { value: string; label: string }) => { items[index] = item }
</script>

<div data-single><Autocomplete aria-label="Fruit" {items} /></div>
<div data-multiple><MultiAutocomplete label="Fruits" {items} open /></div>
